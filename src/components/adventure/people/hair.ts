/**
 * Hair: locks that grow from the parting, follow the round of the skull and
 * hang from its sides, so the whole style turns with the head. What's behind
 * (the back of the hair, tails and buns) is drawn before the body; the rest
 * goes on after the face as one big shape with pointed ends. Then its locks
 * are drawn over each other, from the back ones to the front ones: each is a
 * ribbon that covers what's under it, shaded down the side away from the light
 * and edged where it lies over its neighbour, and its line fades towards the
 * roots. Shine is a row of glints where the locks bend round the crown.
 *
 * Skull places: th in degrees round from the front (right is positive), y in
 * head units (0 crown, 100 chin).
 */
import type { HairBandP, HairP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, Mask, clamp, hash, lerp, mixP, oval, smooth, smoothstep, table, type Art, type P, type Pt } from "./canvas";
import { M } from "./body";
import { cutOf, lineUp, type Kit } from "./cuts";
import type { Face } from "./face";
import type { Rig } from "./rig";
import type { Sway } from "@/lib/adventure/sway";

/** A ribbon of hair. */
export interface Lock {
  spine: P[];
  /** Half widths at the points it was drawn through, in head units. */
  w: number[];
  /** How far along (0…1) it comes free of the hair it grows out of: above that it has no edges. */
  root: number;
  /** No glint on it. */
  dull?: boolean;
  /** It lies flat: it doesn't add to the outline of the style. */
  flat?: boolean;
}

const LEN: Record<NonNullable<HairP["length"]>, number> = { crop: 52, ear: 72, chin: 104, shoulder: 134, chest: 180, waist: 246 };

export interface Hair {
  back: () => void;
  /** `before` is the drawing from before the head: what the head covered. */
  front: (before: ReturnType<Art["copy"]>) => void;
  /** All of it, seen from behind (over the head and the back). */
  rear: () => void;
  /** Where hair is tied up (a bow sits on it). */
  tieAt: P[];
}

/** How a strand that hangs loose bends: the way it points (radians from straight down, to the right of the page) at a place along it (0 its root, 1 its end). */
const bendOf = (w: Sway, side: number, roll: number) => (u: number): number => {
  const free = smoothstep(u * 2.4);
  return (lerp(w.mid, w.tip, u) + w.out * side) * free + roll * (1 - free);
};
const STILL: Sway = { mid: 0, tip: 0, out: 0, near: 0 };
/** The head's places, with everything that hangs below the ears swinging. */
function loose(R: Rig, from: number, to: number): Rig {
  // (with nothing blowing it, hair hangs straight down all the same when the head's tilted)
  const w = R.sway ?? (Math.abs(R.headRoll) > 0.02 ? STILL : null);
  if (!w) return R;
  const k = R.headK;
  const roll = -R.headRoll;
  // (hair that swings towards us or away looks shorter)
  const short = lerp(1, Math.cos(Math.min(1.1, Math.abs(w.near))), 0.8);
  const reach = Math.max(70, to - from) * k;
  const H = (x: number, y: number): P => {
    if (y <= from) return R.H(x, y);
    let [px, py] = R.H(x, from);
    const long = (y - from) * k;
    const bend = bendOf(w, clamp(x / 40, -1, 1), roll);
    const n = 6;
    const step = (long / n) * short;
    for (let i = 0; i < n; i++) {
      const a = bend(Math.min(1, ((i + 0.5) / n) * (long / reach)));
      px += Math.sin(a) * step;
      py += Math.cos(a) * step;
    }
    // (a lock of it keeps its breadth, whichever way it points)
    const way = lerp(lerp(w.mid, w.tip, Math.min(1, long / reach)), roll, 1 - smoothstep((long / reach) * 2.4)) - roll;
    const across = x * k * 0.8;
    px += across * (Math.cos(way) - 1);
    py -= across * Math.sin(way);
    return [px, py];
  };
  return { ...R, H };
}
/** A tail's line, swinging from where it's tied. */
function swung(w: Sway | null, list: readonly P[], side = 0): P[] {
  if (!w) return [...list];
  const run = [0];
  for (let i = 1; i < list.length; i++) run.push(run[i - 1] + Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]));
  const all = run[run.length - 1] || 1;
  // (one at the side of the head comes to rest against it, rather than going right round behind it)
  const held = (v: number) => (v * side < 0 ? v * lerp(1, 0.42, Math.min(1, Math.abs(side))) : v);
  const bend = bendOf({ ...w, mid: held(w.mid), tip: held(w.tip), out: w.out * 1.1 }, side, 0);
  const out: P[] = [list[0]];
  for (let i = 1; i < list.length; i++) {
    const a = -bend((run[i] + run[i - 1]) / 2 / all) * 1.15;
    const [dx, dy] = [list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]];
    const [c, s] = [Math.cos(a), Math.sin(a)];
    out.push([out[i - 1][0] + dx * c - dy * s, out[i - 1][1] + dx * s + dy * c]);
  }
  return out;
}

export function makeHair(g: Art, R0: Rig, F: Face, p: HairP, o: { tips: boolean; mid: HairBandP["band"] | null; hatLine: number | null; hatSide?: number; tieMat: number }): Hair {
  const k = R0.headK;
  const flows = LEN[p.length ?? "crop"] > 90 && (!p.tie || p.tie === "halfUp" || p.tie === "mullet");
  const R = flows ? loose(R0, p.length === "chin" ? 50 : 58, LEN[p.length ?? "crop"]) : R0;
  const yaw = R.yaw * 25;
  const cx = -3.5 * R.yaw;
  const woman = R.sex === "f";
  const crown = p.crown ?? "round";
  const fringe = p.fringe ?? "open";
  const length = p.length ?? "crop";
  const tex = p.texture ?? "straight";
  const cut = p.cut;
  const vol = p.vol ?? 0;
  const tie = p.tie;
  const hat = o.hatLine;
  const tied = !!tie && tie !== "halfUp" && tie !== "mullet";
  const long = LEN[length];
  const falls = !tied && long > 60;
  const wavy = tex === "wavy";
  const curly = tex === "curly";
  /** Short back and sides. */
  const trim = !woman && !falls && !tied && !curly;
  const shaved = crown === "buzz" || crown === "fade" || crown === "mohawk" || crown === "bald" || crown === "balding" || crown === "fauxhawk";
  const thick = (crown === "flat" || crown === "slick" ? 3 : crown === "volume" ? 9 : 5) + vol + (woman && falls ? 2 : 0) + (curly ? 3 : 0);
  const top = -thick;
  const wide = 38.6 + (crown === "slick" || tied ? -0.8 : 1) + (falls && long > 80 ? 0.8 : 0) + (wavy ? 0.8 : 0) + (curly ? 1.5 : 0);
  /** Half the width of the hair at a height. */
  const Rx = (y: number) => (y < 42 ? wide * Math.sqrt(Math.max(0, 1 - ((42 - y) / (42 - top)) ** 2)) : lerp(wide, wide - 2.4, clamp((y - 42) / 40, 0, 1)));
  const Q = (th: number, y: number, r = 1): P => R.H(cx + Rx(Math.max(top + 0.4, y)) * r * Math.sin((clamp(th + yaw, -100, 100) * Math.PI) / 180), y + R.pitch * 2.4 * Math.cos(((th + yaw) * Math.PI) / 180));
  /** The top of the skull (with its hair) over a place across it. */
  const dome = (x: number) => 42 - (42 - top) * Math.sqrt(Math.max(0, 1 - (x / wide) ** 2));
  /** Beside the head: `off` units outside its edge. */
  const edge = (side: number, off: number, y: number): P => R.H(cx + side * (Rx(Math.min(y, 80)) + off), y);
  /** A place on the crown: `a` round from its top (−π/2 left, π/2 right), `out` units off the edge of the hair. */
  const crownAt = (a: number, out = 0): P => R.H(cx + yaw * 0.08 + Math.sin(a) * (wide + out), 42 - Math.cos(a) * (42 - top + out));
  /** A line through places. */
  const thru = (list: readonly P[]): P[] => smooth(list as readonly Pt[], false);
  /** How far to the right a place is turned away from us (0 not, 1 a lot). */
  const farOf = (s: number) => (s * R.yaw > 0 ? Math.min(1, Math.abs(R.yaw)) : 0);

  // --- where hair that's grown past the jaw comes to rest: on the body, whichever way that's turned ---

  /** The way the shoulders are turned (its sine: their front to the right of the page over 0), and how nearly they're side on. */
  const [, chestTo] = R0.facing(R0.m.shoulder);
  const sideOn = smoothstep((Math.abs(chestTo) - 0.85) / 0.13);
  /** Looking back over a shoulder: the side their face is on. */
  const looksTo = R0.over ? Math.sign(R0.yaw || 1) : 0;
  /** The side where what falls past the jaw goes out of sight behind the neck (looking back, or side on), and how far it's gone. */
  const farSide = looksTo || (R0.rear || sideOn < 0.02 ? 0 : Math.sign(chestTo));
  const farBy = looksTo ? 1 : sideOn;
  const tucks = (s: number, y: number) => (s === farSide ? 27 * farBy * smoothstep((y - 74) / 32) : 0);
  /** Whether that's behind the body, where the two meet. */
  const hides = (s: number) => s === farSide && farBy > 0.3;
  /** The body where hair's gone behind it, all but what `near` covers. */
  const bodyOver = (near: Mask | null): Mask => {
    const y = R0.H(0, looksTo ? 60 : 66)[1];
    return g.area((_x, yy) => yy > y).where((x, yy, i) => g.mat[i] !== 0 && !isHair(g.mat[i]) && !near?.has(x, yy));
  };
  /** Put the body back over hair that was painted on it and belongs behind. */
  const hideBehind = (was: ReturnType<Art["copy"]>, near: Mask | null) => {
    const y = R0.H(0, looksTo ? 60 : 66)[1];
    g.restore(g.area((_x, yy) => yy > y).where((x, yy, i) => was.mat[i] !== 0 && !isHair(was.mat[i]) && !near?.has(x, yy)), was);
  };
  /** How far hair that lies on the back reaches to a side of the page at a height, in head units: it goes round the back of the neck and over the shoulder blades, so from the side it's all behind them. */
  const lies = (s: number, y: number): number => {
    const [ox, oy] = R0.H(0, y);
    const h = Math.max(R0.m.neck, oy);
    const size = k / 0.456;
    const x = ([[-17, -1], [-13.5, -14.5], [13.5, -14.5], [17, -1]] as const).map(([a, z]) => R0.at(a * size, z * size, h)[0]);
    return ((s < 0 ? Math.min(...x) : Math.max(...x)) + s * 2 * size - ox) / k;
  };
  /** The edge of the hair down their back on one side of the page (`x` where it would hang straight down from the head). */
  const downBack = (s: number, x: number, y: number): number => {
    const rest = lies(s, y) * table([[100, 1], [124, 1.02], [190, 0.9], [250, 0.84]], y);
    if (s === looksTo) {
      // (out from behind the ear, clear of the jaw and the throat, and down between the shoulder blades)
      const free = table([[46, -20], [70, -25], [92, -21], [112, -13], [140, -3], [200, -3]], y) * s;
      return s > 0 ? Math.min(free, rest) : Math.max(free, rest);
    }
    return lerp(x, rest, smoothstep((y - 62) / 58));
  };

  const normalAt = (s: P[], i: number): P => {
    const a = s[Math.max(0, i - 1)];
    const b = s[Math.min(s.length - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d];
  };
  const widthAt = (w: number[], t: number) => {
    const f = clamp(t, 0, 1) * (w.length - 1);
    const i = Math.min(w.length - 2, Math.floor(f));
    const u = f - i;
    return lerp(w[i], w[i + 1], u * u * (3 - 2 * u)) * k;
  };
  const sides = (l: Lock): [P[], P[]] => {
    const n = l.spine.length;
    const a: P[] = [];
    const b: P[] = [];
    for (let i = 0; i < n; i++) {
      const q = normalAt(l.spine, i);
      const w = widthAt(l.w, i / (n - 1));
      a.push([l.spine[i][0] + q[0] * w, l.spine[i][1] + q[1] * w]);
      b.push([l.spine[i][0] - q[0] * w, l.spine[i][1] - q[1] * w]);
    }
    return [a, b];
  };
  const shapeOf = (l: Lock): P[] => {
    const [a, b] = sides(l);
    return [...a, ...b.reverse()];
  };
  const runOf = (s: P[]) => {
    const out = [0];
    for (let i = 1; i < s.length; i++) out.push(out[i - 1] + Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]));
    return out;
  };
  /** Sway a line from side to side, more the further it is from its roots. */
  const wave = (s: P[], amp: number, period: number, phase = 0): P[] => {
    const run = runOf(s);
    return s.map((q, i) => {
      const n = normalAt(s, i);
      const f = Math.min(1, i / (s.length * 0.35)) * Math.sin((run[i] / k / period) * Math.PI * 2 + phase) * amp * k;
      return [q[0] + n[0] * f, q[1] + n[1] * f];
    });
  };
  const lock = (list: readonly (readonly [P, number])[], root = 0.35, dull = false): Lock => {
    let spine = thru(list.map(([q]) => q));
    if (wavy && !falls) spine = wave(spine, 1.7, 26, hash(list[0][1], list.length + list[list.length - 1][0][0]) * 6);
    return { spine, w: list.map(([, w]) => w), root, dull };
  };

  /** Points a fixed distance apart along a line. */
  const even = (s: P[], step: number): P[] => {
    const out: P[] = [];
    let left = step * 0.5;
    for (let i = 1; i < s.length; i++) {
      const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      let at = left;
      while (at <= d) {
        out.push([lerp(s[i - 1][0], s[i][0], at / (d || 1)), lerp(s[i - 1][1], s[i][1], at / (d || 1))]);
        at += step;
      }
      left = at - d;
    }
    return out;
  };
  const union = (list: Mask[]) => list.reduce((a, b) => a.or(b), new Mask(g.w, g.h));
  /** With a hat on: nothing above its edge, and beside it hair comes out from underneath in a curve. */
  const hold = Math.max(o.hatSide ?? 0, (hat ?? 0) + 1);
  const under = hat === null ? null : [...[[-37, hat], [-38.6, hold - 1], [-39.8, hold + 9], [-43, hold + 19], [-50, hold + 34], [-120, hold + 74], [-120, -160]].map(([x, y]) => R.H(cx + x, y)), ...[[120, -160], [120, hold + 74], [50, hold + 34], [43, hold + 19], [39.8, hold + 9], [38.6, hold - 1], [37, hat]].map(([x, y]) => R.H(cx + x, y))];
  const hatCut = (m: Mask) => (under === null ? m : m.minus(g.mask(under)));
  const HAIR = [M.hair, M.tips] as const;
  const isHair = (m: number) => m === M.hair || m === M.tips || m === M.mid;
  const some = F.px > 0.35;
  /** Close enough to see single strands (a portrait). */
  const near = F.px > 1.2;
  const fat = (list: number[]) => list.map((v) => v * k);

  // --- drawing locks ---------------------------------------------------------------------------

  /** Whether a lock's first side (of `sides`) is the one turned from the light, which comes from the top left. */
  const darkFirst = (l: Lock) => {
    const n = l.spine.length;
    let d = 0;
    for (let i = Math.floor(n * 0.4); i < n; i++) {
      const q = normalAt(l.spine, i);
      d += q[0] * 0.8 + q[1] * 0.6;
    }
    return d > 0;
  };

  /**
   * One lock over the hair that's there: fresh hair where it's free of its
   * roots, a wedge of shade down the side away from the light, and its edges.
   * `inner` is where hair may be drawn, `gloom` the shaded side of the style.
   */
  const drawLock = (l: Lock, inner: Mask, gloom: Mask | null, behind = false) => {
    const n = l.spine.length;
    if (n < 4) return;
    const [a, b] = sides(l);
    const [dark, lit] = darkFirst(l) ? [a, b] : [b, a];
    const from = Math.min(n - 3, Math.floor(n * l.root));
    const own = g.mask([...a.slice(from), ...b.slice(from).reverse()]).and(inner);
    const deep = (i: number) => behind || (gloom !== null && gloom.d[i] === 1);
    let dim = 0;
    let count = 0;
    own.each((_x, _y, i) => {
      count++;
      if (deep(i)) dim++;
    });
    // (on the shaded side the darkest tone stays a thin edge)
    const deep0 = dim > count * 0.6;
    own.each((_x, _y, i) => {
      if (g.tone[i] !== LINE) g.tone[i] = deep(i) ? SHADE : BASE;
    });
    const wedge = dark.slice(from).map((q, i) => {
      const c = l.spine[from + i];
      const f = (deep0 ? 0.5 : 0.8) * smoothstep((i / (n - from)) * 1.7);
      return [lerp(q[0], c[0], f), lerp(q[1], c[1], f)] as P;
    });
    g.mask([...dark.slice(from), ...wedge.reverse()]).and(own).each((_x, _y, i) => {
      if (g.tone[i] !== LINE) g.tone[i] = deep(i) ? DEEP : SHADE;
    });
    if (!some) return;
    const line = (side: P[], w: number[]) =>
      g.stroke(side, fat(w)).and(inner).each((_x, _y, i) => {
        if (g.tone[i] !== LINE) g.tone[i] = behind ? LINE : DEEP;
      });
    line(dark.slice(from), [0.2, 0.7, 1, 1.1]);
    if (F.fine) line(lit.slice(Math.min(n - 2, from + Math.floor((n - from) * 0.3))), [0.2, 0.6, 0.8, 0.8]);
  };

  /** Where the light catches the hair as it bends round the crown. */
  const gleam = (dy = 0): P[] => Array.from({ length: 25 }, (_, i) => { const v = -72 + i * 5; return Q(v - yaw, 12.5 + dy + 13 * (v / 90) ** 2); });
  /** A streak of light along a line, `len` long about its point `i`. */
  const streak = (s: P[], i: number, off: number, len: number, w: number, tone: number, body: Mask) => {
    const run = runOf(s);
    const part: P[] = [];
    for (let j = 0; j < s.length; j++)
      if (Math.abs(run[j] - run[i]) <= (len / 2) * k) {
        const n = normalAt(s, j);
        part.push([s[j][0] + n[0] * off * k, s[j][1] + n[1] * off * k]);
      }
    if (part.length < 2) return;
    g.stroke(part, fat([0.3, w, w, 0.3])).and(body).each((_x, _y, q) => {
      if (HAIR.includes(g.mat[q] as never) && g.tone[q] === (tone === SHINE ? LIGHT : BASE)) g.tone[q] = tone;
    });
  };
  /** Glints on a lock where it crosses a line of light. */
  const glint = (l: Lock, along: P[], body: Mask, size = 1) => {
    if (l.dull || !some || hat !== null) return;
    let best = Infinity;
    let at = -1;
    for (const [i, q] of l.spine.entries())
      for (const c of along) {
        const d = Math.hypot(q[0] - c[0], q[1] - c[1]);
        if (d < best) [best, at] = [d, i];
      }
    if (at < 1 || best > 4 * k) return;
    const w = widthAt(l.w, at / (l.spine.length - 1)) / k;
    const flip = darkFirst(l) ? -1 : 1;
    const seed = l.w.reduce((a, b) => a + b, at);
    const step = near ? 1.15 : 1.5;
    // a cluster of streaks side by side, longest in the middle, ragged at both ends
    for (let off = w * 0.86, n = 0; off > -w * 0.5; off -= step, n++) {
      if (hash(seed, n + 20) < 0.16) continue;
      const mid = 1 - Math.abs((off - w * 0.18) / (w * 0.86)) ** 2;
      streak(l.spine, clamp(at + Math.round((hash(seed, n + 40) - 0.5) * 2), 1, l.spine.length - 2), flip * off, (4 + mid * 6 + hash(seed, n) * 3.4) * size, step * 0.92, LIGHT, body);
    }
    if (F.fine) for (const [n, f] of (near ? [0.5, 0.26] : [0.4]).entries()) streak(l.spine, at, flip * f * w, (4.4 - n * 1.4) * size, near ? 1.1 : 0.9, SHINE, body);
  };

  /** Paint a style: its whole shape in one, the shaded side, then each lock from the back ones to the front ones. */
  const paintAll = (solid: Mask, list: Lock[], q: { gloom?: (all: Mask) => Mask; behind?: boolean; clip?: Mask | null; shine?: P[][]; cast?: boolean; pulled?: boolean } = {}): Mask => {
    let whole = g.neat(solid);
    for (const l of list) if (!l.flat) whole = whole.or(g.mask(shapeOf(l)));
    whole = hatCut(g.solid(whole, 26 * k * k));
    const all = q.clip ? whole.minus(q.clip) : whole;
    if (q.cast !== false && !q.behind) {
      // its shadow on the forehead and cheeks, and on what the lengths lie over
      const chin = R.H(0, 84)[1];
      g.cast(all.where((_x, y) => g.dy(y) < chin), 0.6 * k, (q.pulled ? 1.6 : 4) * k, [M.skin, M.blush, M.shorn]);
      g.cast(all.where((_x, y) => g.dy(y) > chin), 1.6 * k, 2.6 * k);
    }
    const was = q.pulled ? g.mat.slice() : null;
    g.paint(all, M.hair, { tone: q.behind ? SHADE : BASE, line: false });
    const rim = g.rim(whole, g.lw).and(all);
    rim.each((_x, _y, i) => {
      g.tone[i] = LINE;
    });
    const inner = all.minus(rim);
    const gloom = q.gloom ? q.gloom(all) : null;
    if (gloom) g.shade(gloom, M.hair, SHADE);
    for (const l of list) drawLock(l, inner, gloom, q.behind);
    for (const [i, along] of (q.shine ?? []).entries()) for (const l of list) glint(l, along, inner, i ? 1.3 : 1);
    // and a thin line of light just inside the edge at the top of the head, on the side it comes from
    if (q.shine && F.fine && hat === null) {
      const o0 = R.H(0, 0);
      const inside = g.lw + g.px(1.1 * k, 1);
      for (const [from, to] of [[7.5, 25], [3.2, 6.2]] as const)
        inner.where((x, y) => {
          const u = ((g.dy(y) - o0[1]) / k - from) / (to - from);
          if (u < 0 || u > 1 || g.dx(x) > o0[0]) return false;
          const wide = inside + Math.round(1.5 * k * g.S * Math.sin(u * Math.PI) ** 0.6);
          return all.has(x - inside, y - inside) && !all.has(x - wide, y - wide);
        }).each((_x, _y, i) => { if (HAIR.includes(g.mat[i] as never) && g.tone[i] === BASE) g.tone[i] = LIGHT; });
    }
    if (was && some) {
      // combed back, it grows straight out of the skin: a soft edge along the forehead, not a cut one
      const low = R.H(0, 40)[1];
      const edgeOf = rim.where((x, y, i) => g.dy(y) < low && [i + g.w, i + 2 * g.w].some((j) => was[j] === M.skin && !all.d[j]));
      edgeOf.each((x, y, i) => {
        g.tone[i] = !all.has(x, y + 1) && hash(x >> 1, 7) > 0.55 ? SHADE : DEEP;
      });
    }
    return all;
  };

  /** Colour the end of a lock, from `from` (0…1) along it, or below a height. */
  const tip = (l: Lock, from = 0.58, below = -1e9) => {
    if (!o.tips) return;
    const n = l.spine.length;
    let at = Math.max(0, Math.floor(n * (from + (hash(l.w[0] + l.w.length, n + l.spine[n - 1][0]) - 0.5) * 0.1)));
    while (at < n && l.spine[at][1] < below + (hash(at, 3) - 0.5) * k) at++;
    if (n - at < 3) return;
    const [a, b] = sides(l);
    // the colour runs up the middle of the lock in a point
    g.recolour(g.mask([l.spine[Math.max(0, at - Math.round(n * 0.05))], ...a.slice(at), ...b.slice(at).reverse()]), M.hair, M.tips);
  };

  /** The second colour in a band round the head (or lower down), level like a ring, its edges in points along the strands. */
  const middle = () => {
    if (!o.mid) return;
    const end = tied ? (length === "crop" ? 150 : 170) : long;
    // where the lengths end, or their ends take a colour of their own
    const ends = o.tips ? lerp(60, end, 0.6) - 6 : end - 4;
    const crop = !falls && !tied;
    const round: [number, number] = crop ? [9, 28] : [13, 39];
    const lower = (from: number, to: number): [number, number] => (crop ? [22, 40] : [lerp(40, ends, from), lerp(40, ends, to)]);
    const bands = o.mid === "ring" ? [round] : o.mid === "two" ? (crop ? [round] : [round, lower(0.34, 0.72)]) : o.mid === "low" ? [lower(0.3, 0.8)] : [[round[0], crop ? 40 : lerp(40, ends, 0.55)] as [number, number]];
    const hair = g.where(M.hair);
    for (const [b, [from, to]] of bands.entries()) {
      const jag = Math.min(4.4, (to - from) * 0.22);
      // strands of all widths, some running further than others
      const rim = (y: number, seed: number) => {
        const pts: P[] = [];
        for (let x = cx - 90, i = 0; x < cx + 90; i++) {
          // (it bends round the head, a little lower at the front)
          const bend = y < 60 ? 3.4 * (1 - Math.min(1, Math.abs(x - cx - yaw * 0.4) / 40) ** 2) - 1.4 : 0;
          pts.push(R.H(x, y + bend + (i % 2 ? jag : -jag) * (0.15 + hash(i, seed) ** 1.6 * 1.2)));
          x += 1.6 + hash(i, seed + 5) * 3.6;
        }
        return pts;
      };
      g.recolour(g.mask([...rim(from, 71 + b), ...rim(to, 83 + b).reverse()]).and(hair), M.hair, M.mid);
    }
  };

  // --- the shape of the style ------------------------------------------------------------

  const part = fringe === "side" || fringe === "longSide" ? -30 : fringe === "parted" ? -38 : fringe === "choppy" ? -14 : 0;

  // the forehead's edge
  const line = (th: number) => {
    const u = Math.min(1.12, Math.abs(th) / (62 - 26 * farOf(th)));
    if (fringe === "receding") return 14 + (u < 0.3 ? 5 * (1 - (u / 0.3) ** 2) : -6 * Math.sin(Math.min(1, (u - 0.3) / 0.55) * Math.PI)) + 22 * u ** 4;
    if (fringe === "middle" && falls) return 13.5 + 30 * u ** 1.35;
    if (woman) return 18 + 17 * u ** 2.2;
    // (men's: a shallow M, a little higher at the corners)
    return 19.4 - 2.4 * Math.sin(Math.min(1, u / 0.86) * Math.PI) * Math.min(1, u * 2) + 16 * u ** 4;
  };

  /** The hair on the skull, down to the hairline. */
  const capPoly = (): P[] => {
    const low = shaved ? 50 : falls ? 60 : 50;
    // hair cut close can't be seen round the far temple
    const yOf = (s: number) => (shaved && s * R.yaw > 0 ? lerp(low, 25, Math.min(1, Math.abs(R.yaw) * 5)) : low);
    const inset = shaved ? -1.4 : 0;
    const out: Pt[] = [];
    const round = (s: number, i: number) => {
      const y = lerp(yOf(s), top - inset, Math.sin((i / 8) * (Math.PI / 2)));
      out.push([...edge(s, inset - (trim && !shaved ? 2.4 * smoothstep((y - 14) / 30) : 0), y), i ? 0 : 1] as unknown as Pt);
    };
    for (let i = 0; i <= 8; i++) round(-1, i);
    for (let i = 7; i >= 0; i--) round(1, i);
    out.push([...Q(75, yOf(1)), 1] as unknown as Pt);
    for (const th of [69, 62, 46, 30, 14, 0, -14, -30, -46, -62, -69]) out.push([...Q(th, Math.abs(th) === 69 ? Math.min(42, yOf(Math.sign(th)) - 1) : Math.min(line(th), yOf(Math.sign(th || 1))), 0.99)] as unknown as Pt);
    out.push([...Q(-75, yOf(-1)), 1] as unknown as Pt);
    return smooth(out);
  };

  /** The drawing from before the head. */
  let before: ReturnType<Art["copy"]> | null = null;
  /** The head's own skin (never a raised arm's), painted over what was there. */
  const headSkin = (i: number) => g.mat[i] === M.skin && (!before || before.mat[i] !== M.skin || before.tone[i] !== g.tone[i]);
  /** Skin of the head beyond the edges of the hair, row by row, between two heights: the skull or an ear that would stick out of it. */
  const beyond = (m: Mask, y0: number, y1: number, keep = 0): Mask => {
    const out = new Mask(g.w, g.h);
    const [a, b] = [R.H(0, y0)[1], R.H(0, y1)[1]];
    const [near, away] = [R.H(cx - 24, 20)[0], R.H(cx + 24, 20)[0]];
    for (let y = Math.max(0, m.y0); y <= m.y1; y++) {
      const v = g.dy(y);
      if (v < a || v > b) continue;
      let [l, r] = [m.x0, m.x1];
      while (l <= r && !m.has(l, y)) l++;
      while (r >= l && !m.has(r, y)) r--;
      if (l > r) continue;
      // (only at the edges of the head: never across the forehead)
      if (keep >= 0) for (let x = 0; x < l && g.dx(x) < near; x++) if (headSkin(y * g.w + x)) out.set(x, y);
      if (keep <= 0) for (let x = g.w - 1; x > r && g.dx(x) > away; x--) if (headSkin(y * g.w + x)) out.set(x, y);
    }
    return out;
  };

  // --- the lengths at the sides -------------------------------------------------------------

  /** How far the lengths sway out of straight at a height. */
  const sway = (y: number, s: number, u: number) =>
    wavy ? 3.1 * smoothstep((y - 34) / 40) * Math.sin(((y - 40 + u * 7) / 35) * Math.PI * 2 + (s > 0 ? 0.4 : 2.5)) : (long > 120 ? 1.3 : 0.5) * smoothstep((y - 60) / 40) * Math.sin((y - 58) / 21 + (s > 0 ? 0.6 : 2.2) + u);
  /** Hair that falls behind the shoulders rather than in front: neither side, the far one, or both. */
  const drape = p.drape ?? "front";
  /** The side for something worn on one side only (a braid, hair over one shoulder): towards us. Someone who moves keeps it on their left, but side on. */
  const oneSide = R0.over ? -looksTo : !R0.sway ? (R.yaw < 0 ? 1 : -1) : Math.abs(chestTo) > 0.8 ? -Math.sign(chestTo) : 1;
  const behindOf = (s: number) => drape === "back" || (drape === "one" && s !== oneSide);
  /** A place on the hair beside the face: across (0 its outer edge, 1 the inner one) and down. */
  const placeOf = (s: number) => {
    const far = farOf(s) * 6.4;
    const puffy = (p.vol ?? 0) * 0.8 + (cut === "layers" ? 1.4 : 0) + (crown === "volume" ? 1.6 : 0);
    const bob = length === "chin" || length === "ear";
    const outer: [number, number][] = bob
      ? [[8, -0.3], [28, 0.8], [48, 2.4 + puffy], [74, length === "ear" ? 0 : 5 + puffy], [long, length === "ear" ? -3.4 : cut === "choppy" ? 5 : 2.8]]
      : [[8, -0.3], [28, 0.8], [52, 2 + puffy * 0.7], [84, 3.6 + puffy], [lerp(84, long, 0.55), 5.4 + puffy], [long, length === "shoulder" ? 3.4 : 2.4]];
    const inner: [number, number][] = bob
      ? [[8, -24], [26, -15.4 + far * 0.4], [46, -10.6 + far], [74, -9.6 + far], [long, length === "ear" ? -9 + far : -12.4 + far]]
      : [[8, -24], [26, -16 + far * 0.4], [46, -11 + far], [72, -10.4 + far], [98, -14.4 + far * 0.4], [lerp(98, long, 0.6) + 0.5, -15.4], [long + 1, -10]];
    const tuck = cut === "tucked" && s === (R.yaw || !R0.sway ? (R.yaw > 0 ? -1 : 1) : oneSide);
    if (tuck) {
      // behind the ear on the side we see
      inner[2][1] = -2.6;
      inner.splice(3, bob ? 1 : 1, [66, 0.6], [80, -4]);
    }
    const off = (u: number, y: number) => lerp(table(outer, y), table(inner, y), u) + sway(y, s, u) * s;
    const place = (u: number, y: number): P => edge(s, off(u, y) - (long > 90 ? tucks(s, y) : 0), y);
    /** The same, for hair that hangs behind them (its outer edge). */
    const behind = (y: number): P => (long > 90 ? R.H(downBack(s, cx + s * (Rx(Math.min(y, 80)) + off(0.02, y)), y), y) : place(0.02, y));
    return Object.assign(place, { behind });
  };

  /** Everywhere the lengths on one side reach. */
  const sheetOf = (s: number): Mask => {
    const q = placeOf(s);
    const ys = Array.from({ length: 12 }, (_, i) => lerp(20, long + 8, i / 11));
    return g.mask([...ys.map((y) => q(-0.9, y)), ...ys.reverse().map((y) => q(1.35, y))]);
  };

  /** The same for curls and locs, which stand out further. */
  const sideSheet = (s: number): Mask => {
    const ys = Array.from({ length: 12 }, (_, i) => lerp(20, long + 14, i / 11));
    return g.mask([...ys.map((y) => edge(s, 17, y)), ...ys.reverse().map((y) => edge(s, -13, y))]);
  };

  /** The lengths on one side: a solid sheet high up that parts into locks towards the ends. */
  const lengths = (s: number): { solid: P[]; locks: Lock[]; place: (u: number, y: number) => P; end: number } => {
    const place = placeOf(s);
    const end = behindOf(s) ? Math.max(long, 140) : long;
    const blunt = cut === "hime" || cut === "blunt";
    const out: Lock[] = [];
    const bob = length === "chin" || length === "ear";
    // across, how much shorter, how wide
    const plan: readonly (readonly [number, number, number])[] = blunt
      ? [[0.18, 0.6, 3.5], [0.62, 0, 3.5], [0.4, 0.4, 3.4], [0.84, 0.8, 3.1]]
      : bob
        ? [[0.19, 1.6, 3.4], [0.66, 0.4, 3.4], [0.42, 0, 3.6], [0.88, 3, 2.8]]
        : cut === "layers"
          ? [[0.18, 14, 3.4], [0.6, 0, 3.8], [0.38, 6, 3.8], [0.84, 24, 3.2]]
          : [[0.17, 7, 3.5], [0.64, 1, 3.8], [0.4, 0, 3.9], [0.86, 13, 3]];
    const rough = cut === "choppy" ? 9 : 2.6;
    for (const [i, [u, up, w]] of plan.entries()) {
      const e = end - up * (long > 150 ? 1.5 : length === "shoulder" ? 0.7 : 1) - hash(i, s + 11) * rough;
      const drift = bob ? 0.14 : cut === "layers" ? (u < 0.3 ? -0.62 : u < 0.5 ? -0.3 : 0.12) : (i % 2 ? 0.1 : -0.08);
      const flick = length === "ear" && vol > 1;
      const curlIn = cut === "layers" || cut === "choppy" ? 0 : flick ? -3.4 : bob ? 1 : 0.3;
      const pts: [P, number][] = [
        [Q(lerp(part * 0.3 + s * 5, part + s * 2, u), lerp(top + 2, 5, u)), 1.2],
        [place(lerp(0.2, u, 0.9), lerp(9, 11, u)), w * 0.9],
        [place(u, 24), w],
        [place(u, 40), w],
      ];
      const taper = bob ? 8 : cut === "choppy" ? 12 : 17;
      const stops = Math.max(1, Math.round((e - 56 - taper) / (wavy ? 8.5 : long > 90 && s === farSide ? 9 : 24)));
      for (let j = 0; j < stops; j++) pts.push([place(u, lerp(56, e - taper, stops === 1 ? 0.4 : j / (stops - 1))), w * (1 + 0.1 * Math.sin(j * 2 + i))]);
      if (wavy) pts.push([place(u + drift * 0.2, e - taper * 0.5), w * 0.8]);
      pts.push([place(u + drift * 0.4, e - taper * 0.36), w * (blunt ? 1 : 0.56)], [place(clamp(u + drift + curlIn * 0.12, -0.3, 1.1), e), blunt ? w * 0.86 : 0]);
      out.push(lock(pts, i === 0 ? 0.2 : i === 1 ? 0.34 : 0.42));
    }
    if (cut === "layers") {
      // shorter layers over them: each hangs in, then sweeps out in a soft flick
      for (const [u, y, w] of (length === "shoulder" ? [[0.06, 92, 3.8], [0.26, 116, 3.6]] : [[0.06, 90, 3.8], [0.3, 128, 3.8], [0.06, 146, 3.8]]) as [number, number, number][]) {
        if (y > end - 12) continue;
        const o = u > 0.2 ? 0.35 : 1;
        out.push(lock([[Q(s * 50, 8), 1], [place(u + 0.12, 40), w], [place(u + 0.12, lerp(40, y, 0.6)), w * 1.1], [place(u + 0.1, y - 13), w], [edgeOut(place(u - 0.04, y - 4), s, 2.2 * o), w * 0.72], [edgeOut(place(u - 0.1, y - 1), s, 8 * o), 0]], 0.46));
      }
    }
    const low = Math.min(...plan.map(([, up]) => end - up * (long > 150 ? 1.5 : 1))) - (blunt ? 3 : bob ? 8 : 18);
    const solid: Pt[] = [];
    for (let y = 8; y <= low; y += 6) solid.push([...place(0, y)] as unknown as Pt);
    solid.push([...place(0.04, low), 1] as unknown as Pt, [...place(0.96, low), 1] as unknown as Pt);
    for (let y = low; y >= 8; y -= 6) solid.push([...place(1, y)] as unknown as Pt);
    return { solid: smooth(solid), locks: out, place, end };
  };
  const edgeOut = (q: P, s: number, by: number): P => [q[0] + s * by * k, q[1] - by * 0.2 * k];

  // --- fringes -----------------------------------------------------------------------------------

  const bangs = (): Lock[] => {
    const L: Lock[] = [];
    const add = (list: readonly (readonly [number, number, number?])[], w: number[], root = 0.4) => L.push(lock(list.map(([th, y, r], i) => [Q(th, y, r), w[i]] as const), root));
    switch (fringe) {
      case "blunt": {
        // a straight full fringe: broad locks cut level, the odd one lying over its neighbours, longer at the temples
        for (const s of [-1, 1]) add([[s * 14, 1], [s * 40, 14, 1.02], [s * 58, 36, 1.02], [s * 63, 54, 1], [s * 62, woman ? 68 : 56, 0.99]], [2, 5, 4.6, 3.4, 0], 0.4);
        for (const i of [0, 6, 2, 4, 1, 5, 3]) {
          const th = -51 + i * 17;
          const low = 44.6 + Math.abs(th) * 0.045 + hash(i, 1) * 1.4;
          add([[th * 0.3, 1], [th * 0.74, 17, 1.02], [th * 0.95, 32, 1.03], [th, low, 1.01]], [2.4, 6.2, 6.8, i % 2 ? 5.4 : 6.4], i % 2 ? 0.5 : 0.36);
        }
        break;
      }
      case "side":
        // a deep sweep from the parting to the far temple, and a shorter one on the near side
        add([[part - 2, 4], [-48, 14, 1.02], [-60, 32, 1.03], [-65, 52, 1.02], [-61, 66, 1]], [1.6, 5, 5.4, 3.6, 0], 0.3);
        add([[part, 2], [0, 7, 1.04], [36, 21, 1.06], [55, 42, 1.05], [60, woman ? 66 : 56, 1.01]], [2, 7, 8, 6, 0], 0.3);
        add([[part, 4], [-8, 10, 1.04], [22, 24, 1.07], [42, 40, 1.05], [51, 54, 1.02]], [2, 7, 7.4, 5, 0], 0.32);
        add([[part, 6], [-14, 13, 1.03], [8, 24, 1.06], [27, 37, 1.05], [36, 47, 1.02]], [1.6, 5.8, 6.2, 4, 0], 0.34);
        break;
      case "longSide":
        add([[part - 2, 4], [-48, 14, 1.02], [-60, 32, 1.03], [-65, 54, 1.02], [-61, 70, 1]], [1.6, 5, 5.4, 3.6, 0], 0.3);
        add([[part, 1], [8, 6, 1.05], [44, 24, 1.07], [62, 56, 1.06], [58, 88, 1.02], [62, 98, 1.03]], [2, 7.4, 8, 7, 4, 0], 0.28);
        add([[part, 3], [-2, 9, 1.05], [30, 26, 1.08], [46, 54, 1.06], [44, 82, 1.02]], [2, 7.2, 8, 6.4, 0], 0.3);
        add([[part, 5], [-10, 13, 1.04], [14, 29, 1.07], [27, 48, 1.05], [31, 66, 1.02]], [1.8, 6.4, 7, 5, 0], 0.32);
        add([[part, 7], [-17, 16, 1.03], [-2, 27, 1.05], [9, 40, 1.03], [16, 49, 1.01]], [1.4, 4.8, 4.8, 3, 0], 0.36);
        break;
      case "curtain":
        // parted in the middle, out over the brows and away at the cheekbones
        for (const s of [1, -1]) {
          const far = farOf(s) * 5;
          add([[s * 1, 1], [s * 19, 9, 1.05], [s * 42, 27, 1.07], [s * 57, 50, 1.05], [s * (62 - far), 68, 1.01], [s * (74 - far), 79, 1.03]], [1.6, 6, 6.8, 5.4, 3.4, 0], 0.32);
          add([[s * 1, 4], [s * 14, 12, 1.05], [s * 33, 28, 1.08], [s * 48, 46, 1.06], [s * (59 - far), 59, 1.04]], [1.6, 5.6, 6, 4, 0], 0.32);
          add([[s * 1, 7], [s * 9, 14, 1.04], [s * 22, 26, 1.07], [s * 36, 39, 1.05], [s * 46, 46, 1.03]], [1.4, 4.4, 4.6, 3, 0], 0.34);
        }
        break;
      case "middle":
        for (const s of [1, -1]) add([[s * 1, 5], [s * 12, 10, 1.03], [s * 34, 24, 1.04], [s * 53, 44, 1.03], [s * 62, 64, 1]], [1.4, 4.4, 5, 4.4, 0], 0.3);
        break;
      case "wispy":
        // see-through: thin locks of different lengths with gaps between, longer at the temples
        for (const s of [-1, 1]) add([[s * 12, 2], [s * 42, 16, 1.03], [s * 56, 36, 1.04], [s * 62, 56, 1.01], [s * 58, woman ? 72 : 58, 0.99]], [2, 6, 5, 3.4, 0], 0.4);
        for (const [th, y, w, bend] of [[-42, 47, 3.8, -4], [40, 49, 3.8, 5], [22, 45, 3.6, 4], [-25, 46, 3.4, -4], [8, 47.5, 3, 4], [-9, 43, 3.2, -3]] as const) add([[th * 0.3, 2], [th * 0.7, 15, 1.02], [th * 0.92, 29, 1.04], [th + bend * 0.4, y - 7, 1.03], [th + bend * 1.6, y, 1.01]], [2.4, w * 1.5, w * 1.25, w * 0.66, 0], 0.42);
        break;
      case "short":
        if (crown === "flat") {
          for (const [i, th] of [-48, 46, -32, 31, -16, 16, 0].entries()) add([[th * 0.8 + 1, 9], [th * 0.96 + 1, line(th) - 4, 1.01], [th + 3, line(th) + 1.4 + hash(i, 6) * 1.6]], [2, 4.6, 1.2], 0.5);
          break;
        }
        for (const [th, y, d, w] of [[-52, 40, 3, 5], [50, 38, 8, 5.4], [30, 34, 9, 6], [-34, 31, 8, 5.6], [-17, 36.5, 8, 5.8], [12, 29, 8, 5.4], [0, 33.5, 9, 4.6]] as const) add([[th * 0.5 + 2, 6], [th * 0.86, 15, 1.03], [th + d * 0.2, y - 9, 1.04], [th + d, y, 1.02]], [3, w * 1.2, w, 0], 0.42);
        break;
      case "choppy":
        // razored: uneven points falling across the brows
        add([[part - 10, 2], [-46, 14, 1.04], [-60, 34, 1.05], [-64, 54, 1.03], [-58, 70, 1]], [2, 6.6, 6, 4, 0], 0.32);
        for (const [i, [th, y, w]] of ([[62, 72, 6], [50, 52, 5.4], [38, 62, 5.6], [-36, 48, 5], [24, 45, 5.2], [11, 56, 5], [-20, 42, 4.8], [-5, 48, 4.6]] as const).entries())
          add([[part, 2 + (i % 3)], [lerp(part, th, 0.44), 9 + (i % 3), 1.05], [lerp(part, th, 0.84), y * 0.52, 1.07], [th, y * 0.84, 1.05], [th + (th > part ? 5 : -4), y, 1.02]], [2, w * 1.2, w * 1.15, w * 0.6, 0], 0.34);
        break;
      default:
        break;
    }
    return L;
  };

  // --- the top ---------------------------------------------------------------------------------

  /** Locks that make up the top of a short or lifted style, from the back ones to the front ones. */
  const topLocks = (): Lock[] => {
    const L: Lock[] = [];
    /** A lock that stands up over the crown: where it starts, how it leans and how tall it is. */
    const tuft = (a: number, lean: number, h: number, w: number, dull = false) =>
      L.push(lock([[crownAt(a * 0.62 - lean * 0.5, -17), w * 0.5], [crownAt(a * 0.9 - lean * 0.2, -6), w], [crownAt(a + lean * 0.35, h * 0.55), w * 0.74], [crownAt(a + lean, h), 0]], 0.2, dull));
    /** A lock swept up off the forehead and over. */
    const rise = (th: number, a: number, out: number, tipA: number, tipOut: number, w: number, end = 0) =>
      L.push(lock([[Q(th, line(th) + 0.6), w * 0.62], [Q(th * 0.94, line(th) - 8, 1.03), w * 0.95], [crownAt(a, out * 0.5), w * 1.05], [crownAt(lerp(a, tipA, 0.55), out), w * 0.8], [crownAt(tipA, tipOut), end]], 0.06));
    const flat = (l: Lock) => L.push({ ...l, flat: true });
    if (hat !== null) return L;
    if (crown === "spiky")
      for (const [a, lean, h, w] of [[-1.4, -0.12, 3.4, 6.4], [1.44, 0.16, 5, 6.4], [-1.12, 0.02, 8, 7.4], [1.12, 0.22, 8.4, 7.4], [-0.62, 0.02, 10, 8.4], [0.84, 0.2, 13, 8], [-0.86, 0.1, 13, 7.4], [0.24, 0.12, 12, 8.4], [0.5, 0.2, 17, 8.4], [-0.36, 0.14, 18, 8.8], [0.02, 0.2, 20, 8]] as const) tuft(a, lean, h, w);
    else if (crown === "messy") {
      // ruffled: locks thrown both ways from the crown, a few of them standing off it
      const v = woman ? 0.7 : 1;
      const throwOver = (from: number, a: number, out: number, tipA: number, tipOut: number, w: number) => L.push(lock([[crownAt(from, -9), w * 0.5], [crownAt(lerp(from, a, 0.6), out * 0.4 - 1), w], [crownAt(a, out), w * 0.9], [crownAt(tipA, tipOut), 0]], 0.16));
      for (const [f, a, o1, ta, to, w] of [[-0.5, -1.02, 1.6, -1.44, 2, 7], [0.5, 1.04, 1.6, 1.46, 2.4, 7], [-0.2, -0.7, 2.6, -1.12, 4.4, 7], [0.24, 0.8, 3, 1.18, 4.6, 7], [0.02, -0.38, 3.4, -0.76, 7, 6.6], [0, 0.46, 4, 0.88, 6.8, 7], [-0.34, 0.06, 4.6, 0.5, 8.4, 6.6], [-0.5, -0.24, 3.4, 0.14, 7.4, 5.8]] as const) throwOver(f, a, o1 * v, ta, to * v, w);
      // and forwards over the top, to where the fringe starts
      for (const [th, y, d] of [[-34, 22, -6], [30, 20, 8], [-10, 19, 6]] as const) L.push(lock([[Q(th * 0.2, top + 3), 3], [Q(th * 0.7, 8, 1.03), 7], [Q(th + d, y, 1.04), 4.4], [Q(th + d * 2, y + 8, 1.02), 0]], 0.3));
    } else if (crown === "quiff") {
      for (const q of [[34, 0.78, 8, 1.2, 4, 6.6], [-38, -0.92, 6, -0.62, 9, 6.6], [18, 0.5, 13, 1.02, 9, 7], [-20, -0.6, 12, -0.12, 15, 7], [2, 0.02, 15, 0.62, 14.5, 7.4], [-46, -0.74, 7, -0.3, 11, 6], [38, 0.62, 7.6, 1.12, 3.6, 6], [-30, -0.44, 11, 0.16, 15.6, 6.8], [22, 0.34, 11, 0.94, 8.6, 6.6], [-9, -0.1, 12.6, 0.56, 12.6, 7]] as const) rise(...(q as unknown as [number, number, number, number, number, number]));
    } else if (crown === "pomp") {
      for (const [th, a, out, tipA, tipOut, w] of [[40, 0.84, 9, 1.24, 2, 7], [-44, -0.98, 7, -0.6, 10, 7], [26, 0.54, 14, 1.04, 7, 7.6], [-32, -0.7, 12, -0.14, 16, 7.6], [10, 0.2, 16, 0.78, 12, 8], [-14, -0.32, 15.4, 0.34, 16, 8]] as const) rise(th, a, out, tipA, tipOut, w, w * 0.5);
    } else if (fringe === "parted" && !tied) {
      // combed over from the parting, lifted where it leaves it
      const v = 1 + vol * 0.12;
      L.push(lock([[Q(part - 4, 5), 2], [Q(-54, 15, 1.01), 5.6], [Q(-66, 32, 1.01), 5.4], [edge(-1, -2.4, 50), 2]], 0.16));
      L.push(lock([[Q(part - 6, 13), 1.4], [Q(-55, 25, 1.01), 4.4], [Q(-65, 40), 4.4], [edge(-1, -5.6, 56), 0.6]], 0.3));
      L.push(lock([[crownAt(-0.62, -5), 2], [crownAt(-0.3, -4.4 + 2 * v), 5], [crownAt(0.2, -4.6 + 4.4 * v), 7], [crownAt(0.8, -5 + 4 * v), 7], [edge(1, -4.4, 28), 6], [edge(1, -3.4, 48), 1.4]], 0.1));
      L.push(lock([[Q(part + 5, 5), 1.6], [Q(-16, 2.6, 1.05), 5.4], [Q(16, 4, 1.09), 6.6], [Q(45, 12, 1.07), 6.6], [Q(62, 28, 1.05), 5], [Q(70, 46, 1.01), 0]], 0.12));
      L.push(lock([[Q(part + 1, 11), 1.4], [Q(-22, 6.4, 1.06), 5.4], [Q(4, 9, 1.1), 6.6], [Q(32, 16.6, 1.09), 6.2], [Q(52, 28, 1.05), 4.2], [Q(62, 42, 1.01), 0]], 0.12));
      L.push(lock([[Q(part - 1, 16.4), 1], [Q(-26, 11, 1.03), 3.8], [Q(-6, 13.4, 1.07), 4.6], [Q(16, 19.4, 1.06), 3.6], [Q(32, 25.4, 1.03), 0]], 0.16));
    } else if (crown === "slick" || fringe === "receding" || (fringe === "slick" && !tied && !shaved)) {
      // up off the forehead and over, and back past the ears at the sides
      for (const s of [-1, 1]) {
        flat(lock([[Q(s * 60, line(s * 60) + 3), 2.4], [Q(s * 70, 28, 1.01), 5], [edge(s, -4, 34), 5], [edge(s, -2.6, 44), 3]], 0.04));
        flat(lock([[Q(s * 54, line(s * 54)), 2.6], [Q(s * 63, 19, 1.01), 5], [edge(s, -5, 22), 5.4], [edge(s, -2.4, 32), 3.4]], 0.04));
      }
      for (const [th, a, out, ta] of [[-46, -0.86, 1, -1.12], [46, 0.9, 1, 1.16], [-30, -0.52, 2.6, -0.72], [31, 0.6, 2.6, 0.84], [-15, -0.22, 3.6, -0.3], [16, 0.3, 3.4, 0.44], [0, 0.04, 4, 0.08]] as const) flat(lock([[Q(th, line(th) + 0.4), 3], [Q(th * 1.02, line(th) - 7, 1.04), 5], [crownAt(a, out - 3), 5], [crownAt(ta, -1.4), 3]], 0.04));
    } else if (crown === "flat" && fringe === "short") {
      // short, brushed forwards and up: fine strokes over the top, in rows
      for (const [row, y] of [-2, 5, 12].entries()) for (let i = 0; i < 7; i++) {
        const th = -58 + i * 18 + row * 6;
        const h0 = Math.max(y + Math.abs(th) * 0.11 + hash(i, row + 40) * 2, top + 1.4);
        if (h0 + 7 < line(clamp(th, -62, 62)) + 2) flat({ ...lock([[Q(th * 0.94, h0), 0.8], [Q(th + 2, h0 + 4), 2.5], [Q(th + 4, h0 + 8.4), 0]], 0.34), dull: true });
      }
    }
    return L;
  };

  /** The outline of the top where it stands off the skull: a smooth swell, or (for a crop) a short even brush. */
  const swell = (): Mask | null => {
    if (hat !== null || tied && fringe !== "slick" && fringe !== "open") return null;
    const over = (n: number, from: number, to: number, high: (a: number, i: number) => number) => g.mask(smooth([...Array.from({ length: n }, (_, i) => { const a = lerp(from, to, i / (n - 1)); return [...crownAt(a, high(a, i))] as unknown as Pt; }), ...[44, 22, 0, -22, -44].map((th) => [...Q(th, line(th) - 3)] as unknown as Pt)]));
    if (crown === "slick" && !tied) return over(11, -1.25, 1.25, (a) => 4 * Math.cos(clamp(a * 1.2, -1.57, 1.57)));
    if (crown === "flat" && fringe === "short") return g.mask([...Array.from({ length: 33 }, (_, i) => { const a = lerp(-1.1, 1.1, i / 32); return crownAt(a + (i % 2 ? 0.02 : 0), 2.4 * Math.cos(clamp(a * 1.3, -1.57, 1.57)) + (i % 2 ? 1.7 + hash(i, 31) * 1.4 : 0)); }), ...[44, 22, 0, -22, -44].map((th) => Q(th, line(th) - 3))]);
    if (crown === "pomp") return over(13, -1.1, 1.24, (a) => 13 * Math.max(0, Math.cos(clamp((a - 0.02) * 1.5, -1.57, 1.57))) ** 0.7);
    if (crown === "quiff") return over(13, -1.1, 1.2, (a) => 9 * Math.max(0, Math.cos(clamp((a - 0.02) * 1.5, -1.57, 1.57))) ** 0.7);
    return null;
  };

  /** Hair at the sides that stops at the ears. */
  const shortSides = (): Lock[] => {
    const L: Lock[] = [];
    for (const s of [-1, 1]) {
      const f = farOf(s) * 2;
      if (tied && !woman) continue;
      if (!tied) L.push(lock(trim ? [[Q(s * 70, 14), 2], [edge(s, -5.6, 30), 4], [edge(s, -5.4, 42), 3.4], [edge(s, -4.4, 52), 0]] : [[Q(s * 74, 14), 2], [edge(s, -3.6, 32), 4], [edge(s, -3, 46), 4], [edge(s, -2.6, 62), 0]], 0.3, true));
      L.push(lock([[Q(s * 52, 20), 2], [edge(s, -6.4 + f, 36), 4.4], [edge(s, -5 + f, 50), tied ? 1.6 : 3.2], [edge(s, -5.4 + f, tied ? 62 : woman ? 70 : 63), 0]], 0.36, true));
      // a loose strand in front of each ear
      if (tied && woman && fringe !== "slick" && fringe !== "blunt" && fringe !== "wispy") L.push(lock([[Q(s * 50, 20), 1.6], [Q(s * 60, 40, 1.03), 2.8], [edge(s, -4.4 + f, 62), 2.6], [edge(s, -2 + f, 82), 1.9], [edge(s, -6.4 + f, 99), 0]], 0.3, true));
    }
    return L;
  };

  /** Combed towards where it's tied: from the hairline all round. */
  const drawnBack = (): Lock[] => {
    const L: Lock[] = [];
    const up = tie === "ponyHigh" || tie === "bunTop" || tie === "manBun" || tie === "topKnot" || tie === "puff" || tie === "bubble" || tie === "ponyBraid" || tie === "claw";
    if (up) {
      const to = tie === "manBun" ? pony * 15 : tie === "ponyHigh" || tie === "bubble" || tie === "ponyBraid" ? pony * 15 : pony * 4;
      for (const th of [-70, 70, -52, 52, -34, 35, -16, 18, 0]) L.push(lock([[Q(th, Math.abs(th) > 62 ? 48 : line(th) + 0.6), 3.4], [Q(th * 0.95, Math.abs(th) > 62 ? 30 : line(th) - 7, 1.01), 5], [Q(th * 0.74 + to * 0.3, 6, 1.01), 4.6], [R.H(cx + to * 0.8 + th * 0.06, top + 1.5), 2.2]], 0));
      return L.map((l) => ({ ...l, flat: true }));
    }
    // low down: from the parting round the sides
    const p0 = fringe === "middle" || fringe === "blunt" || fringe === "wispy" || fringe === "curtain" ? 0 : part;
    if (fringe === "slick") for (const th of [-60, 60, -40, 40, -20, 20, 0]) L.push(lock([[Q(th, line(th) + 0.6), 3], [Q(th * 0.98, line(th) - 7, 1.01), 5], [Q(th * 0.84, 4, 1.01), 5], [Q(th * 0.6, top + 1), 3]], 0));
    else for (const s of [-1, 1]) for (const [i, u] of [0, 0.5, 1].entries()) L.push(lock([[Q(lerp(p0 * 0.3, p0, u) + s * 2, lerp(top + 2, 9, u)), 1.4], [Q(lerp(s * 56, lerp(p0, s * 50, 0.7), u), lerp(6, 18, u), 1.01), 5.4], [edge(s, lerp(-2, -7, u), lerp(28, 36, u)), 5], [edge(s, -2.4, lerp(46, 52, u)), 3]], 0.12 + i * 0.05));
    return L.map((l) => ({ ...l, flat: true }));
  };

  // --- curls -----------------------------------------------------------------------------------

  /** A springy curl: one lock that swings from side to side, tighter towards its end. Where it turns away it's in shade. */
  const spring = (s0: P[], amp: number, period: number, w: number, phase: number): Lock => {
    const run = runOf(s0);
    const all = run[run.length - 1];
    const dense = even(s0, 1.1 * k);
    const spine = dense.map((q, i) => {
      const d = (i * 1.1 * k) / k;
      const u = clamp((i * 1.1 * k) / all, 0, 1);
      const n = normalAt(dense, i);
      // (the swing leans over, so each turn overhangs the next a little)
      const a = (d / period) * Math.PI * 2 * (1 + u * 0.16) + phase;
      const f = amp * smoothstep(u * 5) * (u > 0.8 ? lerp(1, 0.7, (u - 0.8) / 0.2) : 1) * k;
      const t: P = [-n[1], n[0]];
      const over = Math.sin(a * 2) * f * 0.1;
      return [q[0] + n[0] * Math.sin(a) * f + t[0] * over, q[1] + n[1] * Math.sin(a) * f + t[1] * over] as P;
    });
    return { spine, w: [w * 0.6, w, w, w, w, w, w, w, w * 0.98, w * 0.92, w * 0.76, 0], root: 0, dull: true };
  };
  const drawSpring = (l: Lock, inner: Mask, gloom: Mask | null, behind = false) => {
    const own = g.mask(shapeOf(l)).and(inner);
    const dim = (i: number) => behind || gloom?.d[i] === 1;
    own.each((_x, _y, i) => {
      g.tone[i] = dim(i) ? SHADE : BASE;
    });
    // the turns that swing back are darker, the ones that swing forward catch the light
    const n = l.spine.length;
    let from = 0;
    const way = (i: number) => l.spine[Math.min(n - 1, i + 1)][0] - l.spine[Math.max(0, i - 1)][0] > 0;
    for (let i = 1; i <= n; i++) {
      if (i < n && way(i) === way(from)) continue;
      const run = l.spine.slice(Math.max(0, from), i);
      if (run.length > 3) {
        const mid = Math.floor((from + i) / 2);
        const w = widthAt(l.w, mid / n) / k;
        if (!way(from)) g.stroke(run, run.map((_, j) => Math.sin((Math.PI * j) / (run.length - 1)) * w * 2.1 * k)).and(own).each((_x, _y, j) => {
          g.tone[j] = dim(j) ? DEEP : SHADE;
        });
        else {
          g.stroke(run.map((q) => [q[0], q[1] + w * 0.8 * k] as P), run.map((_, j) => Math.sin((Math.PI * j) / (run.length - 1)) * w * 0.9 * k)).and(own).each((_x, _y, j) => {
            g.tone[j] = dim(j) ? DEEP : SHADE;
          });
          if (F.fine && !behind) g.stroke(run.map((q) => [q[0] - w * 0.12 * k, q[1] - w * 0.42 * k] as P), run.map((_, j) => Math.max(0, Math.sin((Math.PI * j) / (run.length - 1)) - 0.45) * w * 1.1 * k)).and(own).each((_x, _y, j) => {
            if (!dim(j)) g.tone[j] = LIGHT;
          });
        }
      }
      from = i;
    }
    // (it grows out of the hair above it: no line round the root)
    const root = l.spine[0][1] + widthAt(l.w, 0.05) * 1.6;
    if (some) g.rim(own).each((_x, y, i) => {
      const d = g.dy(y) - root;
      if (d > 2 * k) g.tone[i] = LINE;
      else if (d > 0) g.tone[i] = DEEP;
    });
  };
  /** A curl lying on the head: a comma of hair, `turn` radians round. */
  const comma = (x: number, y: number, r: number, a0: number, turn: number, w: number): Lock => {
    const c = R.H(cx + x, y);
    const n = 7;
    const spine: P[] = Array.from({ length: n * 3 }, (_, i) => {
      const t = i / (n * 3 - 1);
      const a = a0 + turn * t;
      const q = r * k * (1 - 0.42 * t);
      return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q * 0.94];
    });
    return { spine, w: [w * 0.35, w * 0.95, w, w * 0.8, 0], root: 0, dull: true };
  };
  const drawComma = (l: Lock, inner: Mask, gloom: Mask | null, behind = false) => {
    drawLock(l, inner, gloom, behind);
    if (!F.fine || behind) return;
    const i = Math.floor(l.spine.length * 0.42);
    streak(l.spine, i, (darkFirst(l) ? -1 : 1) * widthAt(l.w, 0.42) * 0.3 / k, 5, 1.4, LIGHT, inner);
  };

  /** Coils too small to follow: a soft round mass with a grain of little hooks, lighter on the lit side. */
  const coils = (list: [number, number, number][], back: boolean, under?: Mask) => {
    const at = list.map(([x, y, r], i) => ({ c: R.H(x, y), r: r * k * (0.92 + hash(i, 71) * 0.16) }));
    const body = hatCut(g.neat(union([...(under ? [under] : []), ...at.map((b) => g.mask(oval(b.c[0], b.c[1], b.r, b.r * 0.96)))])));
    g.paint(body, M.hair, { tone: back ? SHADE : BASE });
    if (!back) {
      g.shade(g.away(body, 11 * k, 8 * k), M.hair, SHADE);
      g.shade(g.away(body, 4.6 * k, 3.6 * k), M.hair, DEEP);
    }
    if (!some) return body;
    const xs = at.map((b) => b.c[0]);
    const ys = at.map((b) => b.c[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)].map((v, i) => v + (i % 2 ? 9 : -9) * k);
    const step = (F.fine ? 4.4 : 6) * k;
    let n = 0;
    for (let y = y0, row = 0; y < y1; y += step * 0.84, row++)
      for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step) {
        n++;
        const c: P = [x + (hash(n, 73) - 0.5) * step * 0.7, y + (hash(n, 74) - 0.5) * step * 0.6];
        const r = (1.5 + hash(n, 75) * 0.9) * k;
        const u = (x - x0) / (x1 - x0) + (y - y0) / (y1 - y0);
        const roll = hash(n, 76);
        const tone = back ? DEEP : u < 0.62 && roll < 0.5 ? LIGHT : u < 1 && roll < 0.12 ? LIGHT : roll > 0.62 ? DEEP : SHADE;
        const a = hash(n, 78) * 6;
        g.shade(g.stroke(Array.from({ length: 9 }, (_, j) => { const b = a + (3.6 * j) / 8; return [c[0] + Math.cos(b) * r, c[1] + Math.sin(b) * r * 0.9] as P; }), fat([0.3, 0.9, 0.3])).and(body), M.hair, tone);
      }
    return body;
  };
  const afro = (): [number, number, number][] => {
    const out: [number, number, number][] = [];
    const rad = 49 + vol * 2.4;
    for (let ring = 0; ring < 3; ring++) {
      const n = [19, 14, 9][ring];
      const r = rad * [0.94, 0.68, 0.4][ring];
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.9 + (1.2 + (ring === 0 ? 0.24 : 0.1)) * (i / (n - 1))) - (ring === 0 ? 0.37 : 0.16);
        out.push([cx * 1.3 + Math.cos(a) * r, 30 + Math.sin(a) * r * 0.94, 8 + hash(i, ring) * 1.8]);
      }
    }
    return out;
  };

  /** Rope-like strands (locs, twists, box braids): narrow, all alike, with a mark at every turn. */
  const rope = (s: P[], r: number, back: boolean, braided: boolean, dim = false) => {
    const seed = Math.round(s[s.length - 1][0] * 7);
    const l: Lock = { spine: s, w: [r, r, r, r * 0.94, r * (braided ? 0.7 : 0.5)], root: 0 };
    const m = hatCut(g.mask(shapeOf(l)));
    g.paint(m, M.hair, { tone: back || dim ? SHADE : BASE, line: false });
    g.shade(g.away(m, r * 0.8 * k, 0), M.hair, back || dim ? DEEP : SHADE);
    if (some) {
      for (const [n, q] of even(s.slice(Math.floor(hash(seed) * 4)), (braided ? 3.4 : 5) * k).entries()) {
        const w = r * k;
        const nn = normalAt(s, Math.min(s.length - 1, n));
        void nn;
        if (braided) {
          // a V where the three strands cross
          g.shade(g.stroke([[q[0] - w, q[1] - 1.3 * k], [q[0], q[1] + 0.9 * k], [q[0] + w, q[1] - 1.3 * k]], 0.7 * k).and(m), M.hair, back ? LINE : DEEP);
        } else g.shade(g.stroke([[q[0] - w, q[1] + 1.4 * k], [q[0] + w, q[1] - 1.4 * k]], 0.8 * k).and(m), M.hair, back || dim ? DEEP : SHADE);
        if (F.fine && !back && !dim && n % 2 === 1) g.shade(g.stroke([[q[0] - r * 0.4 * k, q[1] + 1.2 * k], [q[0] - r * 0.4 * k, q[1] + 2.4 * k]], 1.2 * k).and(m), M.hair, LIGHT);
      }
    }
    g.rim(m).each((_x, _y, i) => {
      g.tone[i] = LINE;
    });
    tip(l, 0.66);
  };

  // --- tails, buns and braids ------------------------------------------------------------------

  const band = (at: P, rx: number, ry: number, rot = 0) => {
    const m = hatCut(g.mask(oval(at[0], at[1], rx * k, ry * k, rot)));
    g.paint(m, o.tieMat);
    g.shade(g.away(m, 1, 1), o.tieMat, SHADE);
  };
  /** A tail of hair: locks side by side from where it's tied, ending apart. */
  /** Which side of the head a tail hangs on, as it flies out when they spin. */
  const besides = (list: readonly P[]) => {
    const dx = (list[Math.floor(list.length / 2)][0] - R.H(cx, 40)[0]) / k;
    return Math.abs(dx) < 12 ? 0.5 * Math.sign(R.sway?.tip || 1) : clamp(dx / 34, -1, 1);
  };
  const tail = (still: P[], w: number[], seed: number, behind = false) => {
    const list = flows ? still : swung(R.sway, still, besides(still));
    let spine = thru(list);
    const widest = Math.max(...w);
    if (tex === "coily" || curly) {
      const list2 = [-0.7, 0.7, -0.24, 0.3, 0].map((d, j) => spring(spine.slice(1).map((q, i) => { const n = normalAt(spine, i + 1); const f = widest * d * k * Math.min(1, i / 8); return [q[0] + n[0] * f, q[1] + n[1] * f] as P; }).slice(0, spine.length - 1 - j), 2.8, 17 + j, 3.6, j * 1.7 + seed));
      const all = hatCut(g.solid(union([g.mask(shapeOf({ spine: spine.slice(0, Math.floor(spine.length * 0.8)), w: w.map((v) => v * 0.8), root: 0 })), ...list2.map((l) => g.mask(shapeOf(l)))]), 30 * k * k));
      g.paint(all, M.hair, { tone: SHADE });
      const inner = all.minus(g.rim(all, g.lw));
      for (const l of list2) drawSpring(l, inner, g.away(all, widest * 0.5 * k, 0), behind);
      for (const l of list2) tip(l);
      return;
    }
    if (wavy) spine = wave(spine, 3, 38, seed);
    const parts: Lock[] = ([[-0.6, 0.12], [0.62, 0.2], [0.05, 0]] as const).map(([d, up], j) => ({
      spine: spine.map((q, i) => {
        const n = normalAt(spine, i);
        const t = i / (spine.length - 1);
        const f = d * widthAt(w, t) + d * t * t * 4 * k;
        return [q[0] + n[0] * f, q[1] + n[1] * f] as P;
      }).slice(0, spine.length - Math.floor(up * spine.length)),
      w: w.map((v, i) => (i === w.length - 1 ? 0 : v * 0.58)),
      root: j === 2 ? 0.22 : 0.1,
    }));
    const m = paintAll(g.mask(shapeOf({ spine: spine.slice(0, Math.floor(spine.length * 0.74)), w, root: 0 })), parts, { behind, cast: false, gloom: (all) => g.away(all, widest * 0.5 * k, 0) });
    if (F.fine && !behind && hat === null) for (const l of parts) for (const [j, f] of [0.4, -0.2].entries()) streak(l.spine, Math.floor(l.spine.length * (0.3 + hash(seed, j) * 0.05)), (darkFirst(l) ? -1 : 1) * f * widest * 0.5, 12 - j * 4, 2, LIGHT, m);
    for (const q of parts) tip(q);
  };
  /** A coil of hair pinned up: strands wound round, the ends of some working loose. */
  const bun = (x: number, y: number, r: number, loose = false) => {
    const c = R.H(x, y);
    if (tex === "coily" || curly) {
      const list: [number, number, number][] = [];
      for (let i = 0; i < 11; i++) list.push([x + Math.cos(i * 0.571) * r * 0.78, y + Math.sin(i * 0.571) * r * 0.7, r * 0.42]);
      for (let i = 0; i < 5; i++) list.push([x + Math.cos(i * 1.26) * r * 0.36, y + Math.sin(i * 1.26) * r * 0.34, r * 0.42]);
      coils(list, false);
      return;
    }
    const wind = (a0: number, turn: number, rr: number, w: number): Lock => ({
      spine: Array.from({ length: 20 }, (_, i) => {
        const a = a0 + (turn * i) / 19;
        const q = r * k * lerp(rr, rr * 0.8, i / 19);
        return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q * 0.88] as P;
      }),
      w: [0.5, w, w * 1.1, w * 0.8, 0.4],
      root: 0,
      dull: true,
    });
    const locks = [wind(2.4, 2.9, 0.68, r * 0.3), wind(-0.9, 3, 0.66, r * 0.31), wind(0.9, 2.6, 0.72, r * 0.28), wind(3.3, 2.7, 0.34, r * 0.26), wind(0.4, 2.4, 0.3, r * 0.2)];
    if (loose) for (const [a, h, w] of [[-2.05, 0.34, 2.6], [-0.75, 0.4, 2.8], [0.25, 0.26, 2]] as const) locks.unshift(lock([[[c[0] + Math.cos(a) * r * 0.5 * k, c[1] + Math.sin(a) * r * 0.45 * k], w], [[c[0] + Math.cos(a) * r * 0.94 * k, c[1] + Math.sin(a) * r * 0.84 * k], w], [[c[0] + Math.cos(a + 0.3) * r * (1 + h) * k, c[1] + Math.sin(a + 0.3) * r * (1 + h) * 0.9 * k], 0]], 0.2, true));
    const m = paintAll(g.mask(oval(c[0], c[1], r * 0.98 * k, r * 0.86 * k)), locks, { cast: false, gloom: (all) => g.away(all, r * 0.46 * k, r * 0.4 * k) });
    if (F.fine) for (const [a0, rr] of [[3.5, 0.74], [3.7, 0.4]] as const) g.stroke(Array.from({ length: 8 }, (_, i) => { const a = a0 + i * 0.16; return [c[0] + Math.cos(a) * r * rr * k, c[1] + Math.sin(a) * r * rr * 0.88 * k] as P; }), fat([0.3, 1.9, 0.3])).and(m).each((_x, _y, i) => {
      if (g.tone[i] === BASE) g.tone[i] = LIGHT;
    });
    if (o.tips) g.recolour(m.where((_x, y2) => g.dy(y2) < c[1] - r * 0.2 * k), M.hair, M.tips);
  };
  /** A plait: three strands crossing, so plump leaves slope down to the middle from each side in turn; then a band and a tuft. */
  const plait = (still: P[], r: number, front: boolean, ends = true) => {
    const s = ends && !flows ? swung(R.sway, still, besides(still)) : still;
    const step = r * 0.72 * k;
    const spots = even(s, step);
    const last = s[s.length - 1];
    if (ends) {
      const tuft: Lock[] = [-0.5, 0.5, 0].map((d, j) => lock([[[last[0] + d * 0.4 * r * k, last[1] - 1 * k], r * 0.3], [[last[0] + d * r * 1.1 * k, last[1] + r * 1.1 * k], r * 0.4], [[last[0] + d * r * 0.8 * k, last[1] + r * (2.1 + j * 0.2) * k], 0]], 0.1, true));
      paintAll(g.mask(oval(last[0], last[1] + 1.5 * k, r * 0.4 * k, 3 * k)), tuft, { behind: !front, cast: false });
      if (o.tips) for (const l of tuft) tip(l, 0);
    }
    const leaves = spots.map((q, j) => {
      const n = normalAt(s, Math.min(s.length - 1, Math.round((j / Math.max(1, spots.length - 1)) * (s.length - 1))));
      const t: P = [-n[1], n[0]];
      const side = j % 2 ? 1 : -1;
      const size = r * (1 - (j / spots.length) * 0.2) * (j === 0 ? 0.8 : 1) * k;
      const at = (u: number, v: number): P => [q[0] + n[0] * side * u * size + t[0] * v * size, q[1] + n[1] * side * u * size + t[1] * v * size];
      // from high on its own side down past the middle
      return { poly: smooth([[...at(0.5, -1.06), 0], [...at(0.98, -0.55), 0], [...at(0.9, 0.02), 0], [...at(0.35, 0.56), 0], [...at(-0.42, 0.86), 1], [...at(-0.34, 0.1), 0], [...at(0.05, -0.62), 0]] as unknown as Pt[]), a: at(0.72, -0.62), b: at(0.18, 0.18), late: j > spots.length * 0.6 };
    });
    const whole = union(leaves.map((l) => g.mask(l.poly)));
    if (front) g.cast(whole, 1.4 * k, 2 * k);
    g.paint(whole, M.hair, { tone: SHADE });
    const rim = g.rim(whole, g.lw);
    for (const l of leaves) {
      const m = g.mask(l.poly);
      if (o.tips && l.late) g.recolour(m, M.hair, M.tips);
      const inner = m.minus(rim);
      inner.each((_x, _y, i) => {
        g.tone[i] = front ? BASE : SHADE;
      });
      g.shade(g.away(m, r * 0.42 * k, r * 0.34 * k).and(inner), HAIR, front ? SHADE : DEEP);
      g.rim(m).and(inner).each((_x, _y, i) => {
        g.tone[i] = LINE;
      });
      if (F.fine && front) g.shade(g.stroke([l.a, l.b], fat([0.3, 1.7, 0.3])).and(inner), HAIR, LIGHT);
    }
    if (ends) band(last, r * 0.5, r * 0.34);
  };

  const tieAt: P[] = [];
  // (as they move it goes over from one side to the other little by little, never in a jump)
  const B = R0.sway ? clamp(0.4 - R.yaw * 3, -1, 1) : -Math.sign(R.yaw || 1);
  const pony = R0.sway || Math.abs(R.yaw) >= 0.2 ? B : 1;

  // --- the two layers ---------------------------------------------------------------------------

  /** A high ponytail's line, from the tie down. */
  const highTail = (): P[] => (hat !== null ? [R.H(cx + pony * 33, hat + 16), R.H(cx + pony * 49, hat + 17), R.H(cx + pony * 58, hat + 50), R.H(cx + pony * 51, hat + 98), R.H(cx + pony * 55, hat + 132)] : [R.H(cx + pony * 13, 1), R.H(cx + pony * 29, -13), R.H(cx + pony * 51, 6), R.H(cx + pony * 59, 50), R.H(cx + pony * 51, 102), R.H(cx + pony * 56, 142)]);

  /** A place in the hair behind them: across (from one side, -1, to the other) and down, `w` wide each way. */
  const hang = (u: number, w: number, y: number): P => {
    if (long <= 90 && cut !== "cornrows") return R.H(cx + u * w, y);
    const [a, b] = [-1, 1].map((s) => downBack(s, cx + s * w, y));
    return R.H(lerp(a, b, (u + 1) / 2), y);
  };

  /** Twisted up the back of the head: the ends spill over the top of the clip. */
  const twist = () => {
    const x = cx + pony * 10;
    const list = ([[-13, -0.5], [13, 0.6], [-6, -0.2], [7, 0.3]] as const).map(([d, a]) => lock([[R.H(x + d * 0.4, 6), 4], [R.H(x + d * 0.8, -9), 5], [R.H(x + d * 1.3 + a * 8, -20 + Math.abs(d) * 0.4), 0]], 0.1));
    paintAll(g.mask(oval(...R.H(x, 2), 17 * k, 14 * k)), list, { cast: false, gloom: (all) => g.away(all, 7 * k, 4 * k) });
  };
  /** A tail tied at the side of the head: their left. */
  const sideTail = (s: number) => {
    tail([R.H(cx + s * 33, 40), R.H(cx + s * 49, 40), R.H(cx + s * 58, 72), R.H(cx + s * 52, 114), R.H(cx + s * 56, 148)], [4, 9.4, 12, 9.4, 0], 5);
    band(R.H(cx + s * 38.6, 40), 4.4, 5.4, s * 0.2);
  };

  const back = () => {
    if (crown === "bald") return;
    if (tex === "coily" && crown === "coily") {
      coils(afro().map(([x, y, r]) => [x, y + 3, r + 1]), true);
      return;
    }
    // the back of the head, seen past the neck when turned
    if (!shaved || tie) {
      const t = Math.abs(R.yaw);
      const nape = falls ? 90 : woman ? 82 : 78;
      const lean = (s: number) => (s * R.yaw < 0 ? 12 * t : 0);
      const m = hatCut(g.mask(smooth([[...edge(-1, -2.4, 30)], [...edge(-1, -2.2, 50)], [...edge(-1, -5.4 - lean(-1) * 0.7, 66)], [...edge(-1, -15 - lean(-1), nape)], [...edge(1, -15 - lean(1), nape)], [...edge(1, -5.4 - lean(1) * 0.7, 66)], [...edge(1, -2.2, 50)], [...edge(1, -2.4, 30)]] as unknown as Pt[])));
      g.paint(m, M.hair, { tone: SHADE });
      if (some) for (let i = 0; i < 9; i++) g.shade(g.stroke([Q(-80 + i * 20, 46), Q((-80 + i * 20) * 0.84, 82)], fat([0.3, 1, 0.3])).and(m), M.hair, DEEP);
    }
    if (tie === "puff") {
      bun(cx + pony * 6, -14, 25);
      tieAt.push(R.H(cx + pony * 6, 0));
    }
    if (tie === "ponyHigh" || tie === "ponyBraid" || tie === "bubble") {
      const s = highTail();
      if (tie === "ponyHigh") tail(s, hat !== null ? [4, 9.6, 12, 9.6, 0] : [4, 9.4, 12.6, 12, 8.6, 0], 3);
      else if (tie === "ponyBraid") plait(thru(s), 11, true);
      else {
        // tied again and again down its length
        const line = thru(s);
        const stops = even(line, 27 * k);
        for (const [i, q] of stops.entries()) {
          const w = 12.4 - i * 0.7;
          const n = normalAt(line, Math.min(line.length - 1, Math.round(((i + 0.5) / stops.length) * line.length)));
          const t: P = [-n[1], n[0]];
          const at2 = (u: number, v: number): P => [q[0] + (n[0] * u + t[0] * v) * k, q[1] + (n[1] * u + t[1] * v) * k];
          const list = [-0.62, 0.62, 0].map((d) => lock([[at2(d * 3, -14), 1.8], [at2(d * w, -2), w * 0.5], [at2(d * 3, 14), 1.8]], 0.06));
          const m = paintAll(g.mask(smooth([at2(-2.6, -14.4), at2(-w * 0.9, -7), at2(-w, 1), at2(-w * 0.8, 8), at2(-2.6, 14.4), at2(2.6, 14.4), at2(w * 0.8, 8), at2(w, 1), at2(w * 0.9, -7), at2(2.6, -14.4)] as unknown as Pt[])), list, { cast: false, gloom: (all) => g.away(all, w * 0.6 * k, 0) });
          if (F.fine) for (const l of list) streak(l.spine, 8, -1.2, 8, 1.8, LIGHT, m);
          if (o.tips && i > stops.length * 0.55) g.recolour(m, M.hair, M.tips);
        }
        const end = line[line.length - 1];
        for (const [i, q] of stops.entries()) if (i < stops.length - 1) band([lerp(q[0], stops[i + 1][0], 0.5), lerp(q[1], stops[i + 1][1], 0.5)], 3.6, 2.8);
        void end;
      }
      if (hat !== null) band(R.H(cx + pony * 38, hat + 16), 4.4, 5.4, 0.2);
      else {
        band(R.H(cx + pony * 16.6, -4), 5.6, 4.6, pony * 0.5);
        tieAt.push(R.H(cx + pony * 17, -4.4));
      }
    }
    if (tie === "ponySide") {
      sideTail(1);
      tieAt.push(R.H(cx + 38.6, 34));
    }
    if (tie === "ponyLow") {
      const x = cx + B * (R0.sway || Math.abs(R.yaw) >= 0.2 ? 20 : 0);
      tail([R.H(x, 72), R.H(x + B * 9, 86), R.H(x + B * 17, 112), R.H(x + B * 13, 144), R.H(x + B * 19, 172)], [4, 8.6, 10.8, 8.6, 0], 6);
      band(R.H(x + B * 3.4, 78), 5, 4);
    }
    if (tie === "twin" || tie === "twinLow")
      for (const s of [-1, 1]) {
        const y = tie === "twin" ? Math.max(22, (hat ?? 0) + 14) : 66;
        const e = tie === "twin" ? 2 : -3;
        const off = (d: number, down: number) => edge(s, d - tucks(s, y + down) * 0.7, y + down);
        tail([edge(s, e - 3, y), edge(s, e + 13, y - 1), off(e + 21, 32), off(e + 14, 80), off(e + 19, 120)], [3.4, 9.4, 11.8, 9.2, 0], 8 + s);
        band(edge(s, e + 1, y), 4, 5.4, s * 0.2);
        tieAt.push(edge(s, e + 1, y));
      }
    if (tie === "bunLow") bun(cx + B * (R0.sway || Math.abs(R.yaw) >= 0.2 ? 33 : 0), 70, 16);
    if (tie === "claw") twist();
    if (tie === "mullet") {
      const list: Lock[] = [];
      for (const u of [-1, 1, -0.66, 0.66, -0.33, 0.33, 0]) list.push(lock([[R.H(cx + u * 26, 60), 7], [R.H(cx + u * 34, 84), 7.4], [R.H(cx + u * 35, 106), 5.6], [R.H(cx + u * 46, 124 + hash(u * 9, 8) * 9), 0]], 0.2));
      paintAll(g.mask(smooth([R.H(cx - 34, 50), R.H(cx - 38, 80), R.H(cx - 34, 104), R.H(cx + 34, 104), R.H(cx + 38, 80), R.H(cx + 34, 50)] as unknown as Pt[])), list, { behind: true, cast: false });
      if (o.tips) for (const l of list) tip(l, 0.5);
    }
    // cornrows run on into plaits down the back
    if (cut === "cornrows") {
      const end = woman ? 142 : 98;
      for (const [i, u] of [0.1, 0.42, -0.42, 0.74, -0.74, 1, -1].entries())
        rope(thru([R.H(cx + u * 28, 44), hang(u, 34, 72), hang(u, 37, lerp(72, end, 0.6)), hang(u, 38, end + 8 + hash(i, 12) * 9)]), 4, false, true, true);
    }
    if (tex === "locs") {
      if (falls) for (let i = 0; i < 9; i++) rope(thru([R.H(cx - 36 + i * 9, 50), hang(i / 4 - 1, 40, 90), hang(i / 4 - 1, 42, long - 4 + hash(i, 2) * 8)]), 4, true, cut === "box");
      return;
    }
    if (falls && curly) {
      const hs: Lock[] = [];
      const base = g.mask(smooth([edge(-1, -3, 40), hang(-1, 42, 80), hang(-1, 42, long - 14), hang(1, 42, long - 14), hang(1, 42, 80), edge(1, -3, 40)] as unknown as Pt[]));
      for (const [i, u] of [-1, 1, -0.62, 0.62, -0.26, 0.26].entries()) hs.push(spring(thru([R.H(cx + u * 30, 44), hang(u, 42, 84), hang(u, 45, long - hash(i, 3) * 9 + 2)]), 3.2, 18 + i, 4, hash(i, 5) * 6));
      const all = hatCut(union([g.neat(base), ...hs.map((l) => g.mask(shapeOf(l)))]));
      g.paint(all, M.hair, { tone: DEEP });
      const inner = all.minus(g.rim(all, g.lw));
      for (const h of hs) drawSpring(h, inner, null, true);
      return;
    }
    if (falls && length !== "ear") {
      // the hair behind the shoulders, its ends in points
      const end = drape !== "front" ? Math.max(long, 150) : long;
      const L: Lock[] = [];
      const place = { l: placeOf(-1), r: placeOf(1) };
      const at = (u: number, y: number): P => {
        // (u from one outer edge to the other)
        const [a, b] = [place.l.behind(y), place.r.behind(y)];
        const f = (u + 1) / 2;
        return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
      };
      const n = end > 120 ? 8 : 6;
      for (const i of n === 8 ? [0, 7, 2, 5, 1, 6, 3, 4] : [0, 5, 2, 3, 1, 4]) {
        const u = lerp(-0.9, 0.9, i / (n - 1));
        const e = end - 3 - hash(i, 21) * (cut === "choppy" ? 13 : 7) - (1 - Math.abs(u)) * (end > 120 ? -4 : 0);
        L.push(lock([[at(u * 0.8, 44), 5], [at(u, 76), 7], [at(u, lerp(76, e, 0.6)), 7.6], [at(u * 1.02, e - 9), 5.4], [at(u * (i % 2 ? 1.06 : 0.94), e), cut === "blunt" || cut === "hime" ? 4 : 0]], 0.1));
      }
      const low = end - (end > 120 ? 18 : 10);
      const solid = g.mask(smooth([...[40, 60, 84, lerp(84, low, 0.5), low].map((y) => at(-1, y)), ...[low, lerp(84, low, 0.5), 84, 60, 40].map((y) => at(1, y))] as unknown as Pt[]));
      const m = paintAll(solid, L, { behind: true, cast: false });
      // the outer parts still catch the light, and it's deepest behind the neck, where the head keeps it off
      const deep = Math.min(end - 6, 124);
      g.shade(g.mask([at(-0.62, 50), at(-0.6, deep - 16), at(-0.44, deep), at(-0.3, deep - 12), at(-0.08, deep + 5), at(0.12, deep - 10), at(0.34, deep + 3), at(0.48, deep - 12), at(0.64, deep), at(0.7, 50)]).and(m), M.hair, DEEP);
      if (drape !== "front")
        for (const l of L) {
          const x = l.spine[l.spine.length >> 1][0];
          if (x > R.H(cx - 20, 80)[0]) continue;
          g.shade(g.mask(shapeOf({ spine: l.spine, w: l.w.map((v) => v * 0.55), root: 0 })).and(m), M.hair, BASE);
        }
      if (o.tips) for (const l of L) tip(l, 0.6);
    }
  };

  // --- cuts drawn one by one (cuts.ts) ------------------------------------------------------------

  /** A place on the hair as seen straight on, turned with the head: most at the front, less over the top, not at all along the outline (a round head turned is just as round). */
  /** The cut's own half width and top: along that outline nothing turns. */
  let round = { wide: 38.6, high: -12 };
  const spot = (x: number, y: number): P => {
    const W = 38.6;
    const t = clamp(x / W, -1, 1);
    const near = clamp((y + 24) / 44, 0.25, 1);
    const a = Math.asin(t);
    const phi = (yaw * Math.PI * near) / 180;
    const rim = Math.abs(x / round.wide) ** 2.2 + (y < 34 ? ((34 - y) / (34 - round.high)) ** 2.2 : 0);
    const dx = (W * Math.sin(clamp(a + phi, -Math.PI / 2, Math.PI / 2)) - W * t) * smoothstep((0.98 - rim) / 0.24);
    return R.H(cx + x + dx, y + R.pitch * 2.4 * Math.cos(a + phi) * near);
  };
  const kit: Kit = {
    at: spot,
    lock: (pts, w, root = 0.3, more = {}) => ({ spine: thru(pts.map(([x, y]) => spot(x, y))), w: [...w], root, ...more }),
  };
  /** The hair beside the face, from the temple down in front of the ear to `low`. */
  const temple = (s: number, low: number, out = 0): Mask =>
    g.mask(smooth([[...edge(s, out - 1.4, 8)], [...edge(s, out - 1.6, 24)], [...edge(s, out - 2.4, 38)], [...edge(s, out - 3.8, low - 7)], [...spot(s * 35.4, low), 1], [...spot(s * 33.2, low - 9)], [...spot(s * 31.4, 40)], [...spot(s * 28.8, 31.6)], [...spot(s * 23.4, 25)], [...spot(s * 14, 18)]] as unknown as Pt[]));
  /** Even steps from one tone to the next, in the crossed pattern pixel art fades with. */
  const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  /** Cropped sides: dark under the hair on top, thinning to skin on the way down to the ear. */
  const cropped = (m: Mask, from: number, to: number) => {
    const [a, b] = [R.H(0, from)[1], R.H(0, to)[1]];
    m.each((x, y, i) => {
      if (!headSkin(i)) return;
      const f = clamp((g.dy(y) - a) / (b - a), 0, 1) * 4;
      const step = Math.min(4, Math.floor(f) + (f % 1 > DITHER[(y % 4) * 4 + (x % 4)] ? 1 : 0));
      if (step === 4) return;
      const was = g.tone[i];
      g.mat[i] = M.shorn;
      g.tone[i] = was === LINE ? LINE : Math.max(DEEP, DEEP + step - (was < BASE ? 1 : 0));
    });
  };
  /** What's under a lined-up cut: its shape, over a fade. */
  const linedUp = (high: number) => {
    round = { wide: 37, high };
    const solid = hatCut(g.mask(smooth(lineUp(high).map(([x, y, c]) => [...spot(x, y), c ?? 0]) as unknown as Pt[])));
    for (const s of [-1, 1]) cropped(temple(s, 60, 3).or(g.mask([spot(s * 14, 18), spot(s * 24, 25), edge(s, 3, 30), edge(s, 3, 4), spot(s * 30, -14), spot(0, -14)])).minus(solid), 26, 58);
    return solid;
  };
  /** Brushed waves: rings of light and dark from the crown out, sharp along the forehead. */
  const ringed = () => {
    const all = paintAll(linedUp(-6.4), [], { pulled: false });
    const inner = all.minus(g.rim(all, g.lw));
    g.shade(g.away(inner, 9 * k, 2 * k), HAIR, SHADE);
    const ring = (r: number, j: number, dy: number): P[] => Array.from({ length: 49 }, (_, i) => {
      const a = lerp(-0.16, Math.PI + 0.16, i / 48);
      const q = r + Math.sin(a * 11 + j * 2.1) * 0.7;
      return spot(1 + Math.cos(a) * q * 1.24, -8 + dy + Math.sin(a) * q * 0.94);
    });
    const gap = F.fine ? 5.6 : 7.4;
    for (let j = 0; j < 9; j++) {
      const r = 5 + j * gap;
      g.shade(g.stroke(ring(r, j, 0), (F.fine ? 1.9 : 2.2) * k).and(inner), HAIR, DEEP);
      if (!some) continue;
      const lit = ring(r + gap * 0.52, j, 0);
      // (the light comes from the left)
      g.stroke(lit.slice(20, 46), fat([0.2, 1.7, 1.9, 0.3])).and(inner).each((_x, _y, i) => { if (g.tone[i] === BASE) g.tone[i] = LIGHT; });
    }
  };
  /** Cornrows: a row of small plaits, tight to the head, from the forehead back, with the scalp showing between. */
  const rows = () => {
    const solid = linedUp(-6);
    const all = paintAll(solid, [], { cast: true });
    const inner = all.minus(g.rim(all, g.lw));
    inner.each((_x, _y, i) => { g.mat[i] = M.shorn; g.tone[i] = SHADE; });
    const strip = F.fine ? 4.3 : 4.9;
    // (evenly round the head, so another comes into view as one turns away)
    const turns = Array.from({ length: 11 }, (_, i) => (i - 5) * 18 + yaw).filter((th) => Math.abs(th) < 82).sort((a, b) => Math.abs(b) - Math.abs(a));
    for (const th of turns) {
      const x = 37 * Math.sin((th * Math.PI) / 180);
      const down = 24.6 + 12 * smoothstep((Math.abs(th - yaw) - 48) / 14);
      const side = smoothstep((Math.abs(x) - 24) / 10);
      const s = thru([[x * lerp(0.62, 0.8, side), lerp(-9, -3, side)], [x * lerp(0.86, 0.97, side), lerp(1, 6, side)], [x, lerp(12, 18, side)], [x * 1.03, down]].map(([a, b]) => R.H(cx + a, b + R.pitch * 1.6)));
      const row = g.mask(shapeOf({ spine: s, w: [strip * 0.8, strip, strip, strip * 0.72], root: 0 })).and(inner);
      g.paint(row, M.hair, { tone: BASE, line: false });
      g.shade(g.away(row, strip * 0.9 * k, 0), HAIR, SHADE);
      g.rim(row).each((x2, _y, i) => { if (!row.has(x2 + 1, _y) || !row.has(x2 - 1, _y)) g.tone[i] = DEEP; });
      if (!some) continue;
      for (const q of even(s, 4.6 * k)) {
        const w = strip * 0.86 * k;
        g.shade(g.stroke([[q[0] - w, q[1] - 2 * k], [q[0], q[1] + 0.6 * k], [q[0] + w, q[1] - 2 * k]], 0.9 * k).and(row), HAIR, LINE);
        if (F.fine) g.stroke([[q[0] - w * 0.62, q[1] - 0.2 * k], [q[0] - w * 0.12, q[1] + 1.9 * k]], 1.3 * k).and(row).each((_x, _y, i) => { if (g.tone[i] === BASE) g.tone[i] = LIGHT; });
      }
    }
  };

  const styled = () => {
    if (p.style === "waves") return ringed();
    if (p.style === "cornrows") return rows();
    const c = cutOf(p.style!, kit)!;
    round = { wide: Math.max(36, ...c.mass.flat().map(([x]) => Math.abs(x))), high: Math.min(...c.mass.flat().map(([, y]) => y)) };
    const crop = c.sides === "fade" || c.sides === "skin";
    let solid = union(c.mass.map((m) => g.mask(smooth(m.map(([x, y]) => spot(x, y)) as unknown as Pt[]))));
    if (hat === null && !crop) solid = solid.or(beyond(solid, -20, 34));
    const locks = c.locks();
    if (crop) for (const s of [-1, 1]) cropped(temple(s, 58, 3).or(g.mask([spot(s * 14, 18), spot(s * 24, 25), edge(s, 3, 28), edge(s, 3, 4), spot(s * 30, -14), spot(0, -14)])).minus(solid), c.from ?? 13, c.sides === "skin" ? 44 : 55);
    else {
      // (combed back, nothing of the far side shows past the temple)
      for (const s of [-1, 1]) solid = solid.or(temple(s, c.sides === "taper" ? 58 : c.back ? lerp(56, 42, farOf(s)) : 56));
      if (c.sides === "taper") locks.unshift(...[-1, 1].flatMap((s) => [
        { ...lock([[edge(s, -1, 16), 2], [edge(s, -4.6, 30), 3.8], [edge(s, -5, 42), 3.2], [edge(s, -5.6, 54), 0]], 0.3, true) },
        ...(farOf(s) > 0.3 ? [] : [lock([[spot(s * 28, 24), 2], [spot(s * 33, 36), 2.6], [spot(s * 34.6, 48), 2.2], [spot(s * 35.4, 59), 0]], 0.34, true)]),
      ]));
    }
    if (cut === "lines") {
      // a pattern shaved into the side: two lines that bend towards the ear
      const s = -F.s;
      for (const [d, w] of [[0, 2], [5.6, 1.8]] as const) g.paint(g.stroke(thru([edge(s, 1, 15 + d), spot(s * 34, 17.6 + d), spot(s * 28, 24 + d), spot(s * 25, 31 + d)]), w * k).where((_x, _y, i) => g.mat[i] === M.shorn && g.tone[i] !== LINE), M.skin, { line: false });
    }
    if (tie === "topKnot") bun(cx + pony * 3, -17, 13.4);
    const y0 = R.H(0, 2)[1];
    const all = paintAll(solid, locks, {
      gloom: (m) => g.side(m.where((_x, y) => g.dy(y) < R.H(0, 54)[1]), (y) => 8 * k * smoothstep((y - y0) / (14 * k))).and(m),
      pulled: c.back,
      shine: [gleam(c.shine ?? 0)],
    });
    // a fade runs up into the top without a hard line round it
    if (crop && !c.parting && some)
      g.rim(all, g.lw).each((x, y, i) => {
        if (HAIR.includes(g.mat[i] as never) && [i + g.w, i + 2 * g.w, i + 1, i - 1].some((j) => g.mat[j] === M.shorn && g.tone[j] !== LINE)) g.tone[i] = DEEP;
      });
    if (c.parting && some && hat === null) {
      const run = thru(c.parting.map(([x, y]) => spot(x, y)));
      g.shade(g.stroke(run, fat([0.4, 1.5, 1.5])).and(all), HAIR, DEEP);
      g.shade(g.stroke(run.slice(Math.floor(run.length * 0.5)), fat([0.3, 1.1])).and(all), HAIR, LINE);
    }
    if (tie === "topKnot") band(R.H(cx + pony * 2, -7), 6.4, 3);
    if (o.tips) for (const l of locks) if (!l.dull) tip(l, falls ? 0.62 : 0.6);
  };

  const front = () => {
    if (p.style) return styled();
    if (crown === "bald") {
      g.shade(g.stroke(thru([Q(-34, 6), Q(-22, 2), Q(-8, 2)]), fat([1.2, 3.4, 1.2])), M.skin, LIGHT);
      g.shade(g.stroke(thru([Q(-27, 5), Q(-20, 3.4)]), 1.6 * k), M.skin, SHINE);
      return;
    }
    if (crown === "coily") {
      const list = afro().filter(([x, y]) => y < 26 || Math.abs(x - cx) > 33);
      if (tex === "locs") {
        twists();
        return;
      }
      // keep the face clear
      const hairline = g.mask(smooth([...[-66, -52, -34, -14, 6, 26, 44, 60].map((th) => [...Q(th, line(th) - 1, 0.99)] as unknown as Pt), [...Q(68, 74)] as unknown as Pt, [...R.H(0, 120)] as unknown as Pt, [...Q(-68, 74)] as unknown as Pt]));
      const save = hairline.where((_x, _y, i) => g.mat[i] !== 0 && g.mat[i] !== M.hair);
      const was = g.copy();
      const body = coils(list, false, g.mask([...[-60, -30, 0, 30, 60].map((th) => Q(th, 16)), R.H(cx + 34, 62), R.H(cx - 34, 62)]));
      g.restore(save, was);
      g.cast(body.minus(save).where((_x, y) => g.dy(y) < R.H(0, 40)[1]), 0, 3.4 * k, M.skin);
      // (the hairline in the hair's own dark, soft, not a hard edge)
      g.rim(body.minus(save), 1).each((x, y, i) => {
        if (save.has(x, y + 1) || save.has(x + 1, y) || save.has(x - 1, y)) g.tone[i] = LINE;
      });
      return;
    }

    let cap = g.mask(capPoly());
    if (hat === null) cap = cap.or(beyond(cap, -20, shaved ? 18 : 34));
    if (shaved) {
      shavedFront(cap);
      return;
    }
    if (curly) {
      curlyFront(cap);
      return;
    }
    if (tex === "locs") {
      locsFront(cap);
      return;
    }

    // --- straight and wavy hair
    if (tie === "bunTop" || tie === "manBun" || tie === "topKnot") bun(cx + pony * (tie === "manBun" ? 13 : 3), tie === "manBun" ? -5 : -14, tie === "bunTop" ? 17 : 13, cut === "choppy");
    if (tie === "halfUp") bun(cx + pony * 5, -10.5, woman ? 13.5 : 12, cut === "choppy");
    if (tie === "spaceBuns") for (const s of [-1, 1]) bun(cx + s * 28, -6, 14.5);

    const solids: Mask[] = [cap];
    const list: Lock[] = [];
    let clip: Mask | null = null;
    const over: Lock[] = [];
    if (falls) {
      const far = R.yaw < 0 ? -1 : 1;
      const L = [far, -far].map((s) => ({ s, ...lengths(s) }));
      for (const q of L) {
        solids.push(g.mask(q.solid));
        list.push(...q.locks);
        if (behindOf(q.s)) {
          if (long > 150 && drape === "back" && !hides(q.s)) over.push(lock([[q.place(0.9, 60), 1], [q.place(1, 84), 3], [q.place(0.8, 112), 3.6], [q.place(0.95, 140), 2.8], [q.place(0.7, Math.min(long, 172) - (q.s === far ? 8 : 0)), 0]], 0));
        }
      }
      const near = ([-1, 1] as const).filter((s) => !behindOf(s) && !(long > 90 && hides(s)));
      // the others fall behind the neck and shoulders
      if (near.length < 2) clip = bodyOver(near.length ? sheetOf(near[0]) : null);
      if (cut === "hime") for (const s of [-1, 1]) { const f = farOf(s) * 7; list.push(lock([[Q(s * 46, 16), 2], [edge(s, -8 + f * 0.7, 40), 4.6 - f * 0.12], [edge(s, -7.4 + f, 66), 5 - f * 0.12], [edge(s, -7.6 + f, 87), 4.8 - f * 0.12]], 0.34)); }
    } else {
      if (tied) list.push(...drawnBack());
      list.push(...shortSides());
    }
    const up = swell();
    if (up) solids.push(up);
    const topL = topLocks();
    const bangL = bangs();
    list.push(...topL, ...bangL);
    // (a full fringe has no gaps)
    if (fringe === "blunt") solids.push(g.mask([...[-58, -30, 0, 30, 58].map((th) => Q(th, 41.5, 1.01)), Q(50, 14), Q(-50, 14)]));
    const y0 = R.H(0, 2)[1];
    const yb = R.H(0, 54)[1];
    const gloom = (all: Mask) => {
      let m = g.side(all.where((_x, y) => g.dy(y) < yb), (y) => 8 * k * smoothstep((y - y0) / (14 * k)));
      if (falls) for (const s of [-1, 1]) {
        const q = placeOf(s);
        const sheet = g.mask([...Array.from({ length: 9 }, (_, i) => q(-0.3, lerp(40, long + 4, i / 8))), ...Array.from({ length: 9 }, (_, i) => q(1.2, lerp(long + 4, 40, i / 8)))]).and(all);
        m = m.or(g.side(sheet, () => (s > 0 ? 8 : 4) * k));
      }
      return m.and(all);
    };
    const pulled = (tied && (fringe === "slick" || fringe === "open")) || crown === "slick" || crown === "quiff" || crown === "pomp";
    const all = paintAll(union(solids), list, { gloom, clip, pulled, shine: falls ? [gleam(crown === "quiff" || crown === "pomp" ? -8 : 0), Array.from({ length: 12 }, (_, i) => placeOf(-1)(i / 11, 82 - i))] : [gleam(crown === "quiff" || crown === "pomp" ? -8 : 0)] });
    if (over.length) paintAll(new Mask(g.w, g.h), over, {});
    if (falls && cut !== "tucked" && before) g.restore(beyond(all, 34, Math.min(76, long - 4), long > 90 ? -farSide : 0), before);
    // the parting
    if (!tied || fringe !== "slick") parting(all);
    // (under a coloured band the fringe keeps its own colour at the ends, so the band shows)
    if (o.tips) {
      const low = R.H(0, falls ? lerp(60, long, 0.42) : tied ? 40 : 22)[1];
      for (const l of [...list, ...over]) if (!(falls && bangL.includes(l) && l.spine[l.spine.length - 1][1] < R.H(0, 66)[1]) && !(o.mid && o.mid !== "low" && falls && bangL.includes(l)) && !(tied && !bangL.includes(l) && !l.dull)) tip(l, falls && !bangL.includes(l) ? 0.56 : 0.62, topL.includes(l) ? -1e9 : bangL.includes(l) ? (falls ? low : R.H(0, 24)[1]) : low);
    }
    if (tie === "spaceBuns" || tie === "bunTop") tieAt.push(R.H(cx, -6));

    if (tie === "claw" && hat === null) {
      // the clip's teeth, over the twist
      const x = cx + pony * 10;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const m = g.stroke(thru([R.H(x + s * 1.6, -7 + i * 4), R.H(x + s * 8, -8.6 + i * 4.4), R.H(x + s * 12.6, -4 + i * 4.6)]), fat([3, 2.8, 1.2]));
        g.paint(m, o.tieMat, { lineTone: LINE });
      }
      g.paint(g.mask(oval(...R.H(x, -3), 3.4 * k, 7.4 * k)), o.tieMat);
      tieAt.push(R.H(x, -8));
    }
    if (tie === "crownBraid") plait(thru([Q(-86, 40), Q(-70, 22, 1.03), Q(-42, 9, 1.04), Q(-8, 4, 1.03), Q(28, 7, 1.04), Q(60, 19, 1.03), Q(84, 38)]), 6.6, true, false);
    if (tie === "bantu") for (const [th, y] of [[-66, 22], [62, 24], [-30, 4], [26, 5], [-4, -6]] as const) {
      const q = Q(th, Math.max(y, top + 2));
      const h = [(q[0] - R.H(cx, 0)[0]) / k, y] as const;
      bun(cx + h[0], y - 3, 9.4);
    }
    if (tie === "braidSide") {
      const s = oneSide;
      plait(thru([edge(s, -6, 56), edge(s, 0.6, 84), edge(s, -3, 116), edge(s, -9, 154), edge(s, -9, 184)]), 9.6, true);
    }
    if (tie === "braids")
      for (const s of farSide ? [farSide, -farSide] : [-1, 1]) {
        const was = hides(s) ? g.copy() : null;
        plait(thru([[-5 + farOf(s) * 9, 58], [1.6 + farOf(s) * 5, 88], [1, 124], [-3, 170]].map(([d, y]) => edge(s, d - tucks(s, y), y))), 8.4, true);
        if (was) hideBehind(was, null);
      }
  };

  /** The line where the hair parts. */
  const parting = (m: Mask) => {
    if (!some || hat !== null || crown !== "round" && crown !== "volume" || fringe === "blunt" || fringe === "wispy" || fringe === "open" || fringe === "receding" || fringe === "short") return;
    const to = fringe === "parted" ? 16 : fringe === "middle" ? 12 : 8;
    g.shade(g.stroke(thru([Q(part * 0.86, top + 1.4), Q(part, lerp(top, to, 0.55)), Q(part + (part ? 1 : 0), to)]), fat([0.5, 1.4, 0.7])).and(m), HAIR, LINE);
  };

  const shavedFront = (capM: Mask) => {
    let m = hatCut(capM);
    {
      const skin = g.where(M.skin);
      const side = R.yaw > 0 ? 1 : -1;
      const [a, b] = [R.H(0, -6)[1], R.H(0, 22)[1]];
      const mid = R.H(cx, 20)[0];
      if (Math.abs(R.yaw) >= 0.1) {
        // no further out from the skull than cropped hair stands, thinning to nothing as it goes down
        const reach = Array.from({ length: 10 }, (_, q) => [Math.cos((q * Math.PI) / 18), Math.sin((q * Math.PI) / 18)] as const);
        m = m.where((x, y, i) => {
          if (skin.d[i] || (g.dx(x) - mid) * side < 0) return true;
          const r = 7 * k * g.S * (1 - smoothstep((g.dy(y) - a) / (b - a))) + 0.6;
          return reach.some(([c, u]) => skin.has(Math.round(x - side * c * r), Math.round(y + u * r)));
        });
      }
    }
    if (crown === "balding") {
      // thin on top, a band of hair round the back and over the ears
      m = m.minus(g.mask(smooth([[...Q(-74, 19)], [...Q(-78, 12, 1.3)], [...Q(-66, -14, 1.4)], [...Q(0, -26)], [...Q(66, -14, 1.4)], [...Q(78, 12, 1.3)], [...Q(74, 19)], [...Q(62, 27)], [...Q(55, 46)], [...Q(-55, 46)], [...Q(-60, 27)]] as unknown as Pt[])));
    }
    const buzz = crown === "buzz" || crown === "balding";
    // (shaved: only a shadow of hair on the scalp)
    const bare = crown === "buzz" && vol < 0;
    g.paint(m, buzz && !bare ? M.hair : M.shorn, { tone: buzz ? BASE : SHADE, line: (x, y) => buzz || y < R.H(0, 40)[1] || x < 0 });
    g.shade(g.away(m, 6 * k, 0), [M.hair, M.shorn], buzz ? SHADE : DEEP);
    if (some) {
      const y0 = R.H(0, crown === "buzz" ? 30 : 24)[1];
      const y1 = R.H(0, 52)[1];
      m.each((x, y, i) => {
        if (g.tone[i] === LINE) return;
        const down = clamp((g.dy(y) - y0) / (y1 - y0), 0, 1);
        if (!buzz) {
          // the fade: lighter towards the ears
          const r = hash(x, y);
          if (r < down * 1.1) g.tone[i] = Math.min(LIGHT, g.tone[i] + (down > 0.6 ? 2 : 1));
        } else g.tex[i] = (x + y * 2) % 4 < 2 ? (hash(x >> 1, y) < 0.5 ? -46 : -14) : hash(x, y >> 1) < 0.3 ? 40 : 0;
      });
      if (crown === "buzz") g.shade(g.stroke(thru([Q(-34, 7), Q(-20, 1), Q(0, 0)]), fat([1, 5, 1])).where((x, y) => (x + y) % 2 === 0), M.hair, LIGHT);
    }
    if (crown === "balding") {
      g.shade(g.stroke(thru([Q(-34, 6), Q(-22, 2), Q(-8, 2)]), fat([1.2, 3.4, 1.2])), M.skin, LIGHT);
      g.shade(g.stroke(thru([Q(-27, 5), Q(-20, 3.4)]), 1.6 * k), M.skin, SHINE);
      // a few strands still combed over
      if (some) for (const a of [-0.5, -0.1, 0.3]) g.stroke(thru([Q(-58 + a * 16, 12 - a * 5), Q(-34 + a * 12, 7 - a * 5), Q(6 + a * 10, 8 - a * 5)]), fat([1, 1, 0.3])).each((_x, _y, i) => {
        if (g.mat[i] === M.skin && g.tone[i] !== LINE) [g.mat[i], g.tone[i]] = [M.shorn, SHADE];
      });
    }
    if (buzz) return;
    const sideTone = () => {
      if (cut !== "lines") return;
      // a pattern shaved into the side: two lines that bend towards the ear
      const s = -F.s;
      for (const [d, w] of [[0, 1.5], [4.4, 1.1]] as const) g.paint(g.stroke([R.H(s * 37, 30 + d), R.H(s * 31, 33.4 + d), R.H(s * 28.6, 39 + d)], w * k).where((_x, _y, i) => g.mat[i] === M.shorn && g.tone[i] !== LINE), M.skin, { line: false });
    };
    if (crown === "mohawk" || crown === "fauxhawk") {
      // a crest from the hairline back over the crown
      const tall = crown === "mohawk";
      const L: Lock[] = [];
      const half = tall ? 12 : 31;
      const spikes = tall ? [[0.24, 0.1, 21], [-0.26, -0.06, 19], [0.12, 0.08, 29], [-0.14, -0.02, 27], [0, 0.06, 32]] : [[-0.62, 0.02, 6], [0.62, 0.16, 7], [-0.38, 0.1, 11], [0.4, 0.2, 11], [-0.14, 0.16, 14.6], [0.14, 0.2, 15]];
      for (const [a, lean, h] of spikes) {
        const th = (a / (tall ? 0.26 : 0.62)) * half * 0.8;
        L.push(lock([[Q(th * (tall ? 0.7 : 0.94), line(th) + 0.4), tall ? 0.6 : 2.4], [Q(th * 1.02, 9, 1.01), tall ? 4 : 6], [crownAt(a * 0.9, 1), tall ? 4.4 : 6.4], [crownAt(a + lean * 0.5, h * 0.6), tall ? 3.2 : 4.4], [crownAt(a + lean, h), 0]], 0.04));
      }
      if (hat === null) {
        const all = paintAll(new Mask(g.w, g.h), L, { gloom: (q) => g.side(q, () => (tall ? 5 : 9) * k), shine: [gleam(tall ? -4 : -1)] });
        void all;
        if (o.tips) for (const l of L) tip(l, 0.62);
      } else paintAll(new Mask(g.w, g.h), L.map((l) => ({ ...l, dull: true })), {});
      return;
    }
    // a fade with hair left on top
    const lift = 4 + vol * 1.6 + (cut === "flattop" ? 0 : 0);
    if (cut === "flattop") {
      // grown straight up and cut level
      const up = hat === null ? 21 : 0;
      const box = g.mask(smooth([[...Q(-52, 24), 1], [...edge(-1, -1.6, 15), 0], [...R.H(cx - wide * 0.9, 2 - up * 0.5)], [...R.H(cx - wide * 0.86, -up + 1), 0], [...R.H(cx - wide * 0.74, -up - 2.4)], [...R.H(cx, -up - 3.6)], [...R.H(cx + wide * 0.74, -up - 2.4)], [...R.H(cx + wide * 0.86, -up + 1), 0], [...R.H(cx + wide * 0.9, 2 - up * 0.5)], [...edge(1, -1.6, 15), 0], [...Q(52, 24), 1], [...Q(34, line(34))], [...Q(0, line(0))], [...Q(-34, line(34))]] as unknown as Pt[]));
      const body = hatCut(g.neat(box));
      g.paint(body, M.hair);
      g.shade(g.away(body, 12 * k, 0), M.hair, SHADE);
      g.shade(g.away(body, 5 * k, 0), M.hair, DEEP);
      if (some) {
        const step = 4.4 * k;
        const [a, b] = [R.H(cx - wide, -up - 4), R.H(cx + wide, 26)];
        let n = 0;
        for (let y = a[1]; y < b[1]; y += step * 0.84) for (let x = a[0]; x < b[0]; x += step) {
          n++;
          const c: P = [x + (hash(n, 73) - 0.5) * step * 0.7, y + (hash(n, 74) - 0.5) * step * 0.6];
          const u = (x - a[0]) / (b[0] - a[0]) + (y - a[1]) / (b[1] - a[1]);
          const roll = hash(n, 76);
          const s0 = hash(n, 78) * 6;
          g.shade(g.stroke(Array.from({ length: 7 }, (_, j) => [c[0] + Math.cos(s0 + j * 0.55) * 1.8 * k, c[1] + Math.sin(s0 + j * 0.55) * 1.6 * k] as P), fat([0.3, 0.9, 0.3])).and(body), M.hair, u < 0.7 && roll < 0.45 ? LIGHT : roll > 0.6 ? DEEP : SHADE);
        }
      }
      g.cast(body, 0, 3 * k, M.skin);
      return;
    }
    /** On the far side the hair on top stops sooner: it goes out of sight round the head. */
    const ft = (th: number) => th * (1 - 0.36 * farOf(th));
    const lid = g.mask(smooth([[...Q(ft(-60), 25 - 5 * farOf(-1))], [...edge(-1, -1.4, 17)], ...[-27, -14, 1, 15, 28].map((x) => [...R.H(cx + x, dome(x) - lift * (fringe === "slick" && tie !== "topKnot" ? 1.7 : 1) * (1 - (x / 36) ** 2))] as unknown as Pt), [...edge(1, -1.4, 17)], [...Q(ft(60), 25 - 5 * farOf(1))], [...Q(ft(34), line(ft(34)) + 1)], [...Q(0, line(0) + 1.4)], [...Q(ft(-34), line(ft(-34)) + 1)]] as unknown as Pt[]));
    if (curly) {
      curlTop(lid, true);
      return;
    }
    if (tie === "topKnot") bun(cx + pony * 5, -13, 13.5, true);
    const L: Lock[] = [];
    if (tie === "topKnot") for (const th of [-52, 52, -34, 35, -16, 18, 0].map((x) => x * (1 - 0.62 * Math.min(1, farOf(x) * 1.6)))) L.push(lock([[Q(th, Math.min(line(th), 25) + 0.6), 3.4], [Q(th * 0.95, Math.min(line(th), 25) - 7, 1.01), 5], [Q(th * 0.7 + pony * 2, 5, 1.02), 5], [R.H(cx + pony * 5 + th * 0.08, top - 1), 2.2]], 0));
    else if (fringe === "slick") for (const [th, a, ta] of [[-44, -0.78, -0.6], [42, 0.74, 0.98], [-29, -0.5, -0.24], [29, 0.52, 0.8], [-14, -0.24, 0.1], [15, 0.26, 0.56], [0, 0.02, 0.32]] as const) L.push({ ...lock([[Q(ft(th), line(ft(th)) + 0.4), 3], [Q(ft(th) * 1.01, line(ft(th)) - 7, 1.05), 5.2], [crownAt(a, lift - 3), 5.4], [crownAt(ta, lift * 0.6 - 2), 2.6]], 0.03), flat: true });
    else if (fringe === "open" && hat === null) for (const [th, a, out, ta, to, w] of [[-44, -0.86, 3, -0.4, 6, 6], [44, 0.84, 4, 1.16, 1, 6], [-26, -0.52, 5, 0.02, 8, 6.4], [28, 0.52, 6, 1, 3.4, 6.4], [-9, -0.16, 7, 0.42, 8, 6.6], [12, 0.18, 7, 0.76, 5.6, 6.6]] as const)
      L.push(lock([[Q(ft(th), line(ft(th)) + 0.6), w * 0.62], [Q(ft(th) * 0.94, line(ft(th)) - 7, 1.03), w * 0.95], [crownAt(a, out * 0.6), w], [crownAt(lerp(a, ta, 0.55), out), w * 0.8], [crownAt(ta, to), 0]], 0.06));
    else if (fringe === "parted" && hat === null) {
      // combed over from a hard parting, lifted where it leaves it
      const p2 = -45;
      L.push(lock([[Q(p2, 9), 2], [crownAt(-0.5, 1), 5.6], [crownAt(-0.02, 6.4), 7.4], [crownAt(0.5, 5.4), 7], [crownAt(0.98, 1.4), 4.4], [edge(1, -1, 24), 0]], 0.1));
      L.push(lock([[Q(p2, 13), 1.8], [Q(-30, 3, 1.06), 5.6], [Q(0, 0.6, 1.14), 7], [Q(32, 6, 1.12), 6.8], [Q(56, 18, 1.06), 4], [Q(66, 28, 1.01), 0]], 0.1));
      L.push(lock([[Q(p2 + 1, 17), 1.6], [Q(-28, 9, 1.06), 5.4], [Q(-4, 7.4, 1.12), 6.4], [Q(24, 11.6, 1.11), 5.8], [Q(45, 20, 1.05), 3.2], [Q(56, 28, 1.01), 0]], 0.1));
      L.push(lock([[Q(p2 + 2, 21), 1.2], [Q(-30, 14.6, 1.03), 3.8], [Q(-10, 14, 1.08), 4.6], [Q(12, 17.4, 1.07), 3.6], [Q(28, 22, 1.02), 0]], 0.12));
    } else L.push(...topLocks());
    L.push(...(fringe === "short" ? bangs().filter((l) => Math.abs(l.spine[l.spine.length - 1][0] - R.H(cx, 0)[0]) < 29 * k) : bangs()));
    const under = cut === "lines" ? g.copy() : null;
    let m2 = paintAll(lid, L, { gloom: (q) => g.side(q.where((_x, y) => g.dy(y) < R.H(0, 40)[1]), () => 8 * k), shine: [gleam(fringe === "open" ? -4 : 0)] });
    if (under) {
      // cut away over the ear on the side we see, down to what's under it, for the pattern
      const s = -F.s;
      const bare = g.mask([R.H(s * 25, 27), R.H(s * 34, 17), R.H(s * 60, 13), R.H(s * 60, 130), R.H(s * 25, 130)]);
      g.restore(bare, under);
      m2 = m2.minus(bare);
      g.shade(g.rim(m2).where((x, y) => bare.has(x - 1, y) || bare.has(x + 1, y) || bare.has(x, y + 1)), M.hair, LINE);
    }
    if (o.tips) for (const l of L) tip(l, 0.62);
    sideTone();
  };

  /** Loose curls piled on top of the head, falling a little over the forehead. */
  const curlTop = (solid: Mask, faded: boolean, L: Lock[] = []) => {
    const rows: [number, number, number][] = [];
    const v = vol * 0.8 + (faded ? 1 : 0);
    const spread = faded ? 1.02 : 1.42;
    // round the outline, then nearer rows, then those over the forehead
    const count = faded ? 9 : 12;
    for (let i = 0; i < count; i++) {
      const a = lerp(-spread, spread, i / (count - 1));
      rows.push([Math.sin(a) * (wide - 1.6), 42 - Math.cos(a) * (42 - top + v - 1.4), 6.6 + hash(i, 1) * 1.8]);
    }
    for (let i = 0; i < 8; i++) {
      const a = lerp(-1, 1, i / 7) * (faded ? 0.86 : 1.16);
      rows.push([yaw * 0.1 + Math.sin(a) * (wide - 10), 36 - Math.cos(a) * (28 - top * 0.6), 6.8 + hash(i, 2) * 1.8]);
    }
    const low = fringe === "short" ? 7 : fringe === "open" ? 1 : 5;
    for (const [i, th] of [-54, 52, -36, 34, -18, 16, -1].entries()) {
      if (faded && Math.abs(th) > 40) continue;
      rows.push([Rx(30) * 0.95 * Math.sin(((th + yaw) * Math.PI) / 180), line(th) - 8 + low * 0.4, 6.8 + hash(i, 3) * 1.4]);
    }
    for (const [i, th] of [-46, 43, -27, 25, -9, 8].entries()) if (!faded || Math.abs(th) < 40) rows.push([Rx(30) * 0.96 * Math.sin(((th + yaw) * Math.PI) / 180), line(th) - 2.4 + low, 6 + hash(i, 4) * 1.6]);
    for (const [i, [x, y, r]] of rows.entries()) {
      const flip = hash(i, 91) > 0.5 ? 1 : -1;
      L.push(comma(x, y, r, hash(i, 92) * 6.28, flip * (3.6 + hash(i, 93) * 1.2), r * 0.62));
    }
    return finishCurls(solid, L, []);
  };
  /** Paint a head of curls: its whole shape, then the ringlets, then the curls that lie over them. */
  const finishCurls = (solid: Mask, L: Lock[], springs: Lock[], locks: Lock[] = []): Mask => {
    let whole = g.neat(solid);
    for (const l of [...L, ...locks, ...springs]) whole = whole.or(g.mask(shapeOf(l)));
    const all = hatCut(g.solid(whole, 34 * k * k));
    const chin = R.H(0, 84)[1];
    g.cast(all.where((_x, y) => g.dy(y) < chin), 0.6 * k, 3.6 * k, [M.skin, M.blush, M.shorn]);
    g.cast(all.where((_x, y) => g.dy(y) > chin), 1.6 * k, 2.6 * k);
    g.paint(all, M.hair, { tone: SHADE });
    const inner = all.minus(g.rim(all, g.lw));
    const gloom = g.side(all, () => 11 * k).and(all);
    g.shade(solid.and(inner).minus(gloom).where((_x, y) => g.dy(y) < R.H(0, 40)[1]), HAIR, BASE);
    for (const l of springs) drawSpring(l, inner, gloom);
    for (const l of locks) drawLock(l, inner, gloom);
    for (const l of L) drawComma(l, inner, gloom);
    for (const l of locks) glint(l, gleam(), inner);
    if (o.tips) {
      const y = R.H(0, falls ? lerp(60, long, 0.5) : 0)[1];
      if (falls) g.recolour(all.where((x, yy) => g.dy(yy) > y + Math.sin(x * 0.9) * 2.4 * k), M.hair, M.tips);
      else for (const [i, l] of L.entries()) if (i % 2 === 0) g.recolour(g.mask(shapeOf(l)).and(all), M.hair, M.tips);
    }
    return all;
  };
  const curlyFront = (capM: Mask) => {
    if (!falls || length === "ear") {
      const sideR = length === "ear" ? 66 : 50;
      const solid = capM.or(union([-1, 1].map((s) => g.mask(smooth([edge(s, -9, 20), edge(s, 1, 24), edge(s, 2, sideR - 14), edge(s, -3, sideR), edge(s, -9 + farOf(s) * 3, sideR - 8)] as unknown as Pt[])))));
      curlTopWithSides(solid, sideR);
      return;
    }
    // long: waves from the parting that wind into ringlets
    const springs: Lock[] = [];
    const locks: Lock[] = [];
    const L: Lock[] = [];
    const solids: Mask[] = [capM];
    const p0 = fringe === "middle" ? 0 : -16;
    const far = R.yaw < 0 ? -1 : 1;
    const end = long - 6;
    for (const s of [far, -far]) {
      const f = farOf(s) * 6;
      // (on the far side they go behind the neck)
      const E = (d: number, y: number) => edge(s, d - tucks(s, y), y);
      const out = (y: number) => table([[20, 1], [46, 5 + vol], [80, 8.5 + vol], [lerp(80, end, 0.6), 9 + vol], [end, 5]], y);
      solids.push(g.mask(smooth([edge(s, -14, 24), edge(s, 0.6, 24), E(3, 46), E(5, 78), ...(end > 124 ? [E(5, 104)] : []), E(4, end - 16), E(-9, end - 16), ...(end > 124 ? [E(-9, 104)] : []), E(-9 + f, 76), E(-9 + f, 46)] as unknown as Pt[])));
      for (const [i, [u, up, y0]] of ([[0.5, 4, 46], [0.02, 15, 34], [0.98, 24, 52], [0.28, 0, 40], [0.76, 10, 44], [0.1, 34, 30]] as const).entries()) {
        const x = (y: number) => lerp(out(y) + 0.6, -10 + f * smoothstep((90 - y) / 20), u);
        const e = end + 4 - up * (long < 116 ? 0.4 : 1);
        springs.push(spring(thru([E(x(y0) - 1, y0), E(x(lerp(y0, 80, 0.5)), lerp(y0, 80, 0.5)), E(x(80), 80), E(x(lerp(80, e, 0.6)), lerp(80, e, 0.6)), E(x(e) + (i % 2 ? 2 : -1), e)]), 3.1 + hash(i, s + 5) * 0.7, 17 + hash(i, s + 9) * 4, 3.5, hash(i, s + 3) * 6.28));
      }
      // waves over the crown
      for (const [i, u] of [0, 0.34, 0.68, 1].entries()) {
        const spine = wave(thru([Q(lerp(p0 * 0.3 + s * 4, p0 + s * 2, u), lerp(top + 2, 9, u)), Q(lerp(s * 46, lerp(p0, s * 40, 0.6), u), lerp(0, 9, u), 1.03), Q(lerp(s * 80, s * 58, u), lerp(14, 27, u), 1.05), edge(s, lerp(6, -7 + f, u), lerp(38, 46, u)), edge(s, lerp(8, -8 + f, u), lerp(54, 66, u))]), 2, 17, i * 1.9 + s);
        locks.push({ spine, w: [1.6, 5.4, 5.6, 4.6, 0], root: 0.12 });
      }
    }
    if (fringe !== "middle") for (const [i, [th, y]] of ([[-46, 40], [44, 38], [-28, 34], [26, 34], [8, 31], [-9, 32]] as const).entries()) {
      const spine = wave(thru([Q(p0 + (th - p0) * 0.1, 3), Q(lerp(p0, th, 0.6), 10, 1.05), Q(th, 22, 1.07), Q(th + (th > p0 ? 4 : -4), y, 1.03)]), 1.8, 14, i * 2.1);
      locks.push({ spine, w: [1.6, 4.8, 4.8, 0], root: 0.2 });
      const q = Q(th + (th > p0 ? 3 : -3), y - 1.6, 1.03);
      L.push(comma((q[0] - R.H(cx, 0)[0]) / k, y - 1.6, 4.4, hash(i, 94) * 6, (i % 2 ? 1 : -1) * 4, 2.8));
    }
    const was = long > 90 && farSide && hides(farSide) ? g.copy() : null;
    finishCurls(union(solids), L, springs, locks);
    if (was) hideBehind(was, sideSheet(-farSide));
  };
  const curlTopWithSides = (solid: Mask, low: number) => {
    const L: Lock[] = [];
    for (const s of [-1, 1]) for (const [i, y] of (low > 60 ? [30, 41, 52, 63, 36, 48, 59] : [30, 40, 49, 35, 45]).entries()) {
      const outer = i < (low > 60 ? 4 : 3);
      L.push(comma(s * (Rx(y) + (outer ? 0.6 : -7 + farOf(s) * 4)), y, 6 + hash(i, s + 6), hash(i, s + 7) * 6, (hash(i, s + 8) > 0.5 ? 1 : -1) * 4, 3.8));
    }
    curlTop(solid, false, L);
  };

  /** Short twists that stand up and fall outwards. */
  const twists = () => {
    const capM = hatCut(g.mask(capPoly()));
    g.cast(capM, 0, 3 * k, M.skin);
    g.paint(capM, M.hair, { tone: SHADE });
    if (hat !== null) {
      for (let i = 0; i < 11; i++) { const th = -66 + i * 13; rope(thru([Q(th, line(clamp(th, -62, 62)) - 2), Q(th * 1.02, line(clamp(th, -62, 62)) + 5, 1.03)]), 3.6, false, false); }
      return;
    }
    // back rows first: each starts on the scalp, arches up and hangs outwards
    const rows: [number, number, number, number][] = [];
    for (let i = 0; i < 9; i++) rows.push([-1.36 + i * 0.34, 8, 0.2, 9]);
    for (let i = 0; i < 8; i++) rows.push([-1.2 + i * 0.342, -3, 0.24, 9]);
    for (const [i, [a, foot, lean, h]] of rows.entries()) {
      const s = a < -0.06 ? -1 : 1;
      const tipA = a + s * (lean + Math.abs(a) * 0.12);
      rope(thru([crownAt(a * 0.86, -foot - 6), crownAt(a, h * 0.4 - (foot > 0 ? 0 : 3)), crownAt(lerp(a, tipA, 0.7), h * 0.9 - (foot > 0 ? 0 : 5)), crownAt(tipA + s * 0.08, h * 0.42 - (foot > 0 ? 2 : 7) - hash(i, 5) * 2)]), 3.7, false, false, a > 0.85);
    }
    for (const [i, th] of [-58, 56, -42, 41, -26, 26, -10, 10].entries()) {
      const s = th < 0 ? -1 : 1;
      rope(thru([Q(th * 0.7, 4), Q(th * 0.88, 8, 1.08), Q(th + s * 3, 18, 1.1), Q(th + s * 6, 27 + hash(i, 6) * 5 + Math.abs(th) * 0.1, 1.06)]), 3.7, false, false, th > 45);
    }
  };

  const locsFront = (capM: Mask) => {
    const m = hatCut(capM);
    g.cast(m, 0, 4 * k, M.skin);
    g.paint(m, M.hair);
    g.shade(g.away(m, 7 * k, 0), M.hair, SHADE);
    const up = tie === "topKnot" || tie === "manBun" || tie === "bunTop";
    if (up)
      for (const i of [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6]) {
        const th = -82 + i * 15;
        rope(thru([Q(th, line(clamp(th, -62, 62)) + (Math.abs(th) > 62 && th * R.yaw <= 0 ? 10 : 0)), Q(th * 0.72, 8), Q(th * 0.3, -3)]), 4.2, false, cut === "box", th > 48);
      }
    else
      for (const s of [R.yaw < 0 ? -1 : 1, R.yaw < 0 ? 1 : -1]) {
        const far = farOf(s) * 6.4;
        const was = long > 90 && hides(s) ? g.copy() : null;
        // the ones at the back first; the front ones fall beside the face
        for (let i = 5; i >= 0; i--) {
          const u = i / 5;
          const off = lerp(-8, 8, u) + far * (1 - u * 0.7);
          rope(thru([Q(s * 2, -2 + u), Q(s * lerp(15, 62, u), lerp(13, 3, u), 1.02), Q(s * lerp(52, 88, u), lerp(30, 24, u), 1.03), edge(s, off, 62), ...[[off + 1.6, lerp(62, long, 0.5)], [off + (i % 2 ? 2.4 : 0.4), long - 10 + hash(i, s + 3) * 14]].map(([d, y]) => edge(s, d - (long > 90 ? tucks(s, y) : 0), y))]), 4.3, false, cut === "box", s > 0 && u > 0.5);
        }
        if (was) hideBehind(was, null);
      }
    if (tie === "topKnot") {
      // up through the tie, over, and down all round it like a fountain
      for (const [i, a] of [-1, 1, -0.72, 0.75, -0.46, 0.5, -0.2, 0.22].entries()) {
        const u = Math.abs(a);
        rope(thru([R.H(cx + a * 3, -5), R.H(cx + a * 9, -20 + u * 3), R.H(cx + a * 19, -18 + u * 5), R.H(cx + a * (24 + hash(i, 8) * 3), [1, 7, -5, 0, -10, -6, -14, -11][i])]), 4.4, false, cut === "box", a > 0.3);
      }
    }
    if (tie === "topKnot") {
      band(R.H(cx, -5), 8, 4);
    } else if (tie) bun(cx + pony * 5, -13, 16);
  };

  /** The whole of it from behind: the back of the head, the lengths down the back, and whatever it's tied into. */
  /** The back of a cut drawn by hand, when its sides are short: the top combed down over a fade. False when the usual back will do. */
  const rearOf = (dome: P[], at: (u: number, y: number) => P, x: number): boolean => {
    // the nape: off to the other side when they look back at us
    const nx = R.over ? cx - 24 * R.yaw : x;
    const skull = () => hatCut(g.mask(smooth([...dome, at(0.97, 44), at(0.93, 57), at(0.8, 68), at(0.52, 76), at(0.2, 77), at(-0.2, 77), at(-0.52, 76), at(-0.8, 68), at(-0.93, 57), at(-0.97, 44)] as unknown as Pt[])));
    if (p.style === "cornrows") {
      const m = skull();
      g.paint(m, M.shorn, { tone: SHADE });
      g.shade(g.away(m, 7 * k, 0), M.shorn, DEEP);
      const end = woman ? 150 : 106;
      for (const i of [0, 6, 1, 5, 2, 4, 3]) {
        const u = lerp(-0.88, 0.88, i / 6);
        rope(thru([R.H(x + u * 17, top + 4), at(u, 22), at(u * 0.92, 46), R.over ? R.H(nx + u * 15, 66) : at(u * 0.6, 68), R.H(nx + u * (R.over ? 13 : 17), 84), R.H(nx + u * (woman ? 24 : 18) * (R.over ? 0.8 : 1), end + (i % 2) * 5)]), 4.2, false, true);
      }
      return true;
    }
    if (p.style === "waves") {
      const all = paintAll(skull(), [], { pulled: false });
      const inner = all.minus(g.rim(all, g.lw));
      g.shade(g.away(inner, 9 * k, 2 * k), HAIR, SHADE);
      for (let y = 6; y < 74; y += F.fine ? 6 : 8) g.shade(g.stroke(thru([at(-1, y - 7), at(-0.5, y), at(0, y + 2), at(0.5, y), at(1, y - 7)]), 1.8 * k).and(inner), HAIR, DEEP);
      return true;
    }
    const c = cutOf(p.style!, kit);
    if (!c || (c.sides === "grown" && p.style !== "slick" && p.style !== "pomp")) return false;
    const knot = tie === "topKnot";
    const mullet = tie === "mullet";
    const crop = c.sides === "fade" || c.sides === "skin";
    // how far down the longer hair comes: in the middle, and at the sides
    const [mid, side] = mullet ? [122, 58] : p.style === "bowl" ? [50, 50] : crop ? [42, 28] : [66, 50];
    const solid = mullet
      ? [...dome, at(0.99, 40), at(R.over && nx < cx ? 0.5 : 0.88, side), R.H(nx + 22, 82), R.H(nx + 26, mid - 12), R.H(nx, mid - 6), R.H(nx - 26, mid - 12), R.H(nx - 22, 82), at(R.over && nx > cx ? -0.5 : -0.88, side), at(-0.99, 40)]
      : smooth([...dome, at(1, Math.min(40, side - 4)), at(0.95, side), at(0.74, lerp(side, mid, 0.62)), at(0.4, mid - 1), at(0, mid), at(-0.4, mid - 1), at(-0.74, lerp(side, mid, 0.62)), at(-0.95, side), at(-1, Math.min(40, side - 4))] as unknown as Pt[]);
    if (!mullet) cropped(skull(), crop ? 30 : 52, c.sides === "skin" ? 68 : 80);
    const L: Lock[] = [];
    for (const i of [0, 6, 1, 5, 2, 4, 3]) {
      const u = lerp(-0.9, 0.9, i / 6);
      const low = lerp(mid, mullet ? mid - 6 : side, Math.abs(u) ** 1.6) - (p.style === "bowl" ? 0 : hash(i, 23) * 5);
      const pull = mullet ? 0.72 : 0.94;
      if (mullet) L.push(lock([[R.H(x + u * 12, top + 5), 3], [at(u * 0.86, 20), 6], [at(u * 0.9, 50), 6.2], [R.H(nx + u * 20, 82), 5.8], [R.H(nx + u * 25, low - 12), 5.4], [R.H(nx + u * (28 + hash(i, 8) * 6), low + 3 - Math.abs(u) * 5), 0]], 0.12));
      else if (knot) L.push(lock([[at(u * 0.98, low), 3], [at(u * 0.8, 14), 5.4], [R.H(x + u * 5, 0), 2.4]], 0, true));
      else L.push(lock([[R.H(x + u * 12, top + 5), 3], [at(u * 0.86, Math.min(20, low * 0.5)), 6], [at(u * 0.98, lerp(20, low, 0.5)), 6.4], [at(u * pull, low - 6), 4.6], [at(u * pull * 0.96, low), p.style === "bowl" ? 4 : 0]], 0.12));
    }
    paintAll(g.mask(solid), L, { gloom: (m) => g.away(m, 9 * k, 0), shine: [gleam(6)], pulled: false });
    if (o.tips && !knot) for (const q of L) tip(q, 0.62);
    if (knot && !R.over) bun(x, -6, 16);
    return true;
  };

  const rear = () => {
    if (crown === "bald") return;
    const x = cx + 5 * R.yaw;
    // where hair's tied: looking back at us over a shoulder, the back of the head is off to the other side
    const tx = cx + (R.over ? -25 : 5) * R.yaw;
    const puffs = tex === "coily" && crown === "coily";
    if (puffs && !tied) {
      const list = afro();
      for (const [y, w] of [[34, 34], [52, 32], [68, 26]] as const) for (let i = 0; i < 5; i++) list.push([cx + w * (i / 2 - 1), y, 13]);
      coils(list, false);
      return;
    }
    const sideAt = (s: number) => {
      const place = placeOf(s);
      return (y: number): P => (falls ? place.behind(y) : edge(s, y > 60 ? -0.012 * (y - 60) ** 2 : 0, y));
    };
    const [l, r] = [sideAt(-1), sideAt(1)];
    const at = (u: number, y: number): P => mixP(l(y), r(y), (u + 1) / 2);
    const dome = Array.from({ length: 13 }, (_, i) => crownAt(lerp(-1.45, 1.45, i / 12)));
    if (p.style && rearOf(dome, at, x)) return;
    if (shaved) {
      // close cut: the shape of the skull, thinning to nothing at the neck
      const buzz = crown === "buzz" || crown === "balding";
      const low = woman ? 78 : 74;
      const m = hatCut(g.mask(smooth([...dome, at(0.97, 44), at(0.93, 57), at(0.8, 67), at(0.52, low + 1), at(0.2, low + 1.6), at(-0.2, low + 1.6), at(-0.52, low + 1), at(-0.8, 67), at(-0.93, 57), at(-0.97, 44)] as unknown as Pt[])));
      g.paint(m, buzz && vol >= 0 ? M.hair : M.shorn, { tone: buzz ? BASE : SHADE });
      g.shade(g.away(m, 7 * k, 0), [M.hair, M.shorn], buzz ? SHADE : DEEP);
      if (crown === "balding") g.paint(hatCut(g.mask(oval(...R.H(x, 14), 25 * k, 21 * k))), M.skin, { lineTone: DEEP });
      if (crown === "mohawk" || crown === "fauxhawk" || crown === "fade") {
        const w = crown === "mohawk" ? 8 : crown === "fade" ? 30 : 17;
        const end = crown === "mohawk" ? 72 : crown === "fade" ? 34 : 56;
        const list = [-0.7, 0.7, 0].map((u) => lock([[R.H(x + u * w * 0.6, top + 4), w * 0.4], [R.H(x + u * w, 18), w * 0.5], [R.H(x + u * w * 0.8, end), 0]], 0.1));
        paintAll(g.mask(smooth([R.H(x - w * 0.7, top - (crown === "mohawk" ? 14 : 3)), R.H(x + w * 0.7, top - (crown === "mohawk" ? 14 : 3)), R.H(x + w, 16), R.H(x + w * 0.6, end), R.H(x - w * 0.6, end), R.H(x - w, 16)] as unknown as Pt[])), list, { cast: false });
      }
      if (!tie) return;
    }
    const up = tie === "ponyHigh" || tie === "bunTop" || tie === "manBun" || tie === "topKnot" || tie === "puff" || tie === "bubble" || tie === "ponyBraid" || tie === "claw" || tie === "spaceBuns" || tie === "twin" || tie === "crownBraid" || tie === "bantu";
    const low = falls ? long : tied ? (up ? 74 : 78) : woman ? 84 : trim ? 72 : 80;
    const blunt = cut === "blunt" || cut === "hime";
    if (!shaved) {
      // (long hair ends in a round: longest down the middle of the back)
      const drop = !falls ? 0 : blunt ? 3 : low > 150 ? 22 : low > 110 ? 13 : 5;
      const rows = falls ? [40, 60, 84, 100, 116, 132, 150, 175, 205].filter((y) => y < low - (low > 120 ? 22 : 9) - drop).concat(low - (low > 120 ? 14 : 5) - drop) : [40, 56, low - 10];
      const hem = falls ? [0.72, 0.36, 0, -0.36, -0.72].map((u) => at(u, low - (low > 120 ? 14 : 5) - drop * Math.abs(u) ** 1.8)) : [at(0.5, low), at(-0.5, low)];
      // (cut short, it follows the skull in to the neck)
      const crop = !falls && !tied;
      const solid = crop
        ? smooth([...dome, at(1, 40), at(0.97, 54), at(0.86, 65), at(0.68, low - 8), at(0.36, low - 1), at(0, low), at(-0.36, low - 1), at(-0.68, low - 8), at(-0.86, 65), at(-0.97, 54), at(-1, 40)] as unknown as Pt[])
        : [...dome, ...rows.map((y) => r(y)), ...hem, ...[...rows].reverse().map((y) => l(y))];
      const curl = (y: number, i: number): number => (wavy && falls ? 2.8 * smoothstep((y - 34) / 40) * Math.sin(((y - 40 + i * 5) / 37) * Math.PI * 2) * k : 0);
      const to1 = (u: number, y: number, i: number): P => { const q = at(u, y); return [q[0] + curl(y, i), q[1]]; };
      // strands from the crown down, or drawn in to where it's tied
      const L: Lock[] = [];
      const n = falls && low > 110 ? 9 : 7;
      const to = tied ? R.H(tx, up ? 6 : tie === "bunLow" || tie === "ponyLow" ? 68 : 60) : null;
      for (const i of [...Array(n).keys()].sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) {
        const u = lerp(-0.92, 0.92, i / (n - 1));
        if (to) L.push(lock(up ? [[at(u, low - 2), 3], [at(u * 0.94, 46), 6], [mixP(at(u * 0.7, 20), to, 0.4), 5], [to, 2]] : [[R.H(x + u * 20, top + 3), 4], [at(u * 0.96, 26), 6], [at(u * 0.9, 50), 5.4], [to, 2]], 0));
        else {
          if (crop) {
            const e = low - Math.abs(u) ** 1.7 * 22 - hash(i, 23) * 4;
            L.push(lock([[R.H(x + u * 12, top + 5), 3], [at(u * 0.86, 24), 6.2], [at(u * 0.98, lerp(24, e, 0.55)), 6.2], [at(u * 0.84, e - 8), 4.4], [at(u * (i % 2 ? 0.74 : 0.66), e + 1.4), 0]], 0.1));
            continue;
          }
          const e = low - (blunt ? 0 : hash(i, 23) * (cut === "choppy" ? 12 : 6)) - (falls ? drop * Math.abs(u) ** 1.8 - 2 : 0);
          L.push(lock([[R.H(x + u * 12, top + 5), 3], [at(u * 0.86, 24), 6.4], ...(wavy && falls ? [0.22, 0.4, 0.58, 0.76].map((f): [P, number] => [to1(u, lerp(24, low, f), i), 7.6]) : [[at(u, lerp(24, low, 0.55)), falls ? 8 : 6.6] as [P, number]]), [to1(u * 1.01, e - 8, i), falls ? 6.4 : 4.6], [to1(u * (i % 2 ? 1.05 : 0.95), e, i), blunt ? 4 : 0]], 0.1));
        }
      }
      const all = paintAll(g.mask(solid), to ? L.map((q) => ({ ...q, flat: true })) : L, { gloom: (m) => g.away(m, 9 * k, 0), shine: [gleam(6)], pulled: false });
      if (falls && !curly && tex !== "locs" && some) {
        // partings between the strands on the side towards the light, where the locks have no edge of their own
        const inner = all.minus(g.rim(all, g.lw * 2));
        for (const [i, u] of [-0.78, -0.6, -0.42, -0.22, -0.04, 0.16].entries()) {
          const [a, b] = [lerp(18, 40, hash(i, 41)), low - 6 - drop * Math.abs(u) ** 1.8 - hash(i, 43) * 16];
          const y0 = lerp(a, b, i % 2 ? 0.34 : 0.04);
          const pts = Array.from({ length: 7 }, (_, j) => to1(u * (y0 + ((b - y0) * j) / 6 < 40 ? 0.94 : 1) + (hash(i, 45) - 0.5) * 0.06 * (j / 6), lerp(y0, b, j / 6), i));
          g.shade(g.stroke(thru(pts), fat([0.3, 1.1, 1.3, 1.5, 0.5])).and(inner), HAIR, i % 3 === 1 ? DEEP : SHADE);
        }
      }
      if (curly || puffs || tex === "locs") {
        // curls, coils and locs: rows of them all the way down
        if (tex === "locs") for (let i = 0; i < 9; i++) { const u = lerp(-0.92, 0.92, i / 8); rope(thru([R.H(x + u * 18, top + 5), at(u, 30), at(u, lerp(30, low, 0.6)), at(u, low + hash(i, 2) * 6)]), 4, false, cut === "box"); }
        else if (curly) for (const [i, u] of [-0.9, 0.9, -0.55, 0.55, -0.2, 0.24].entries()) drawSpring(spring(thru([R.H(x + u * 16, top + 8), at(u, 36), at(u, lerp(36, low, 0.6)), at(u, low - hash(i, 3) * 6)]), 3, 17 + i, 4, i), all.minus(g.rim(all, g.lw)), null, false);
      }
      if (o.tips && !to) for (const q of L) tip(q, 0.62);
    }
    switch (tie) {
      // (what sits on top of the head is drawn with the face when they look back at us)
      case "halfUp":
        if (!R.over) bun(tx, -9, woman ? 13.5 : 12, cut === "choppy");
        break;
      case "ponySide":
        sideTail(-1);
        break;
      case "ponyHigh":
        tail([R.H(tx, 8), R.H(tx + 2, 26), R.H(tx + 7, 66), R.H(tx + 3, 108), R.H(tx + 8, 146)], [5, 10, 13, 11, 0], 3);
        band(R.H(tx, 9), 6, 4.6);
        break;
      case "ponyBraid":
        plait(thru([R.H(tx, 10), R.H(tx + 3, 50), R.H(tx + 1, 100), R.H(tx + 5, 156)]), 10, true);
        band(R.H(tx, 8), 6, 4.6);
        break;
      case "bubble":
        for (const [i, y] of [22, 50, 78, 105, 130].entries()) {
          g.paint(g.mask(oval(...R.H(tx, y), (13 - i) * k, 13 * k)), M.hair);
          band(R.H(tx, y - 14), 5, 3.4);
        }
        break;
      case "ponyLow":
        tail([R.H(tx, 70), R.H(tx, 84), R.H(tx + 4, 112), R.H(tx + 1, 144), R.H(tx + 5, 172)], [5, 9, 11, 9, 0], 6);
        band(R.H(tx, 74), 5.4, 4);
        break;
      case "braidSide":
        plait(thru([R.H(tx, 62), R.H(tx + 8, 88), R.H(tx + 5, 126), R.H(tx + 8, 172)]), 8.4, true);
        break;
      case "braids":
        // (looking back at us, they're drawn with the face)
        if (!R.over) for (const s of [-1, 1]) plait(thru([R.H(tx + s * 18, 64), R.H(tx + s * 24, 96), R.H(tx + s * 24, 130), R.H(tx + s * 26, 170)]), 8.4, true);
        break;
      case "twin":
      case "twinLow":
        for (const s of [-1, 1]) {
          const y = tie === "twin" ? 24 : 64;
          tail([edge(s, -4, y), edge(s, 12, y), edge(s, 19, y + 32), edge(s, 12, y + 78), edge(s, 16, y + 116)], [3.4, 9.4, 11.8, 9.2, 0], 8 + s);
          band(edge(s, 0, y), 4, 5.4, s * 0.2);
        }
        break;
      case "bunLow":
        bun(tx, 62, 17);
        break;
      case "puff":
        bun(tx, -2, 26);
        break;
      case "spaceBuns":
        if (!R.over) for (const s of [-1, 1]) bun(cx + s * 27, 0, 15);
        break;
      case "bunTop":
      case "manBun":
      case "topKnot":
        if (!R.over) bun(tx, tie === "manBun" ? 14 : -6, 16);
        break;
      case "claw":
        if (R.over) twist();
        else bun(tx, 34, 17, true);
        break;
      case "crownBraid":
        if (!R.over) plait(thru([at(-0.95, 46), at(-0.5, 60), at(0, 64), at(0.5, 60), at(0.95, 46)]), 6.6, true, false);
        break;
      case "bantu":
        if (!R.over) for (const [a, b] of [[-22, 10], [20, 12], [-2, -4], [-14, 40], [16, 42]] as const) bun(tx + a, b, 9);
        break;
      default:
    }
  };

  return {
    back,
    rear: () => {
      rear();
      middle();
    },
    front: (was) => {
      before = was;
      front();
      middle();
    },
    tieAt,
  };
}

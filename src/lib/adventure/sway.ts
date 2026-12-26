/**
 * Hair that moves: long hair and tails lag behind the head, swing past it when
 * it stops, fly out when someone spins and float up when they drop. Worked out
 * once for a whole motion, as two weights on a string (one halfway down, one at
 * the ends) that the head drags about, until it goes round the same way each
 * time.
 */
import type { Motion } from "./motions";

export interface Sway {
  /** How far from hanging straight, halfway down and at the ends (radians): to the right of the page. */
  mid: number;
  tip: number;
  /** How far it flies out all round (radians). */
  out: number;
  /** How far the ends come towards us (over 0) or go away from us (radians): it looks that much shorter. */
  near: number;
}

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
/** What gravity is, in units of the picture (someone is about 330 tall) a second, a second. */
const G = 1900;
/** How big a head is round, from its middle to the hair at its back; and someone's leg. */
const HEAD = 17;
const LEG = 153;
/** Livelier than real hair, so it shows at this size. */
const LIVELY = 3.5;

/** Where the head is and how it's turned, at each frame. */
interface Track { x: number; z: number; y: number; turn: number; tilt: number }

/** One value between frames, round and round. */
const between = (list: readonly number[], at: number, step = 0): number => {
  const n = list.length;
  const f = ((at % n) + n) % n;
  const i = Math.floor(f);
  const [a, b] = [list[i], list[(i + 1) % n] + (i === n - 1 ? step : 0)];
  const u = f - i;
  return a + (b - a) * u * u * (3 - 2 * u) + Math.floor(at / n) * step;
};

/** One weight on its string: pulled back under the head, slowed by the air. */
interface Bob { x: number; z: number; vx: number; vz: number }
const swing = (b: Bob, ax: number, az: number, pull: number, slow: number, dt: number) => {
  b.vx += (-pull * b.x - slow * b.vx - ax) * dt;
  b.vz += (-pull * b.z - slow * b.vz - az) * dt;
  b.x += b.vx * dt;
  b.z += b.vz * dt;
};
const soft = (v: number, most: number) => most * Math.tanh(v / most);

/** The hair at each frame of a motion, across and ahead of the way someone faces (before they're turned to face the page's way). */
export interface Loose { side: [mid: number, tip: number]; ahead: [mid: number, tip: number]; out: number }

export function looseHair(m: Motion): Loose[] {
  const n = m.frames;
  const still = (): Loose => ({ side: [0, 0], ahead: [0, 0], out: 0 });
  if (n < 3) return Array.from({ length: n }, still);
  const lively = LIVELY * (m.flick ?? 1);
  const most = m.flick ? 1.8 : 1.25;
  // --- where the head goes ---
  let spun = 0;
  let last = 0;
  const track = Array.from({ length: n }, (_, i): Track => {
    const F = m.at(i / n);
    const w = m.whole?.(i / n);
    const spin = w?.spin ?? 0;
    spun += ((((spin - last) % 8) + 12) % 8) - 4;
    last = spin;
    const body = (spun * 45 + (F.turn ?? 0)) * RAD;
    const up = body + ((F.twist ?? 0) + (F.head?.yaw ?? 0) * 45) * RAD;
    // (across and ahead of the body: its lean and tilt, a nod, a tipped head)
    const side = (F.lean ?? 0) + (F.hips ?? 0) * 0.4 + (F.shoulders ?? 0) * 0.5 + (F.head?.roll ?? 0) * 0.62;
    const ahead = (F.push?.[0] ?? 0) + (F.push?.[1] ?? 0) * 0.5 + (F.head?.pitch ?? 0) * 13;
    const roll = (w?.tilt ?? 0) * RAD;
    return {
      x: side * Math.cos(body) + ahead * Math.sin(body) - HEAD * Math.sin(up) + (w?.aside ?? 0),
      z: -side * Math.sin(body) + ahead * Math.cos(body) - HEAD * Math.cos(up),
      y: (F.up ?? 0) * LEG + (w?.lift ?? 0) - (F.head?.pitch ?? 0) * 5,
      turn: up,
      tilt: roll,
    };
  });
  const round = (k: "turn" | "tilt") => Math.round((track[n - 1][k] - track[0][k]) / TAU) * TAU;
  const turns = round("turn");
  const [xs, zs, ys, ts, ls] = (["x", "z", "y", "turn", "tilt"] as const).map((k) => track.map((q) => q[k]));
  // --- the weights it drags along ---
  const steps = Math.max(6, Math.round((m.secs / n) * 240));
  const dt = m.secs / n / steps;
  const per = 1 / steps;
  const [half, ends]: [Bob, Bob] = [{ x: 0, z: 0, vx: 0, vz: 0 }, { x: 0, z: 0, vx: 0, vz: 0 }];
  let out = 0;
  const all: Loose[] = [];
  const rounds = Math.max(3, Math.ceil(3 / m.secs));
  const second = (list: readonly number[], f: number, step = 0) => (between(list, f + per, step) - 2 * between(list, f, step) + between(list, f - per, step)) / (dt * dt);
  for (let j = 0; j < rounds * n; j++) {
    if (j >= (rounds - 1) * n) {
      const spin = (m.whole?.((j % n) / n)?.spin ?? 0) * 45 * RAD;
      const [c, s] = [Math.cos(spin), Math.sin(spin)];
      const lean = (b: Bob, long: number): [number, number] => [soft((lively * (b.x * c - b.z * s)) / long, most), soft((lively * (b.x * s + b.z * c)) / long, most * 0.95)];
      const [p, q] = [lean(half, 46), lean(ends, 62)];
      // (it lifts and drops with every step)
      const wind = (m.breeze ?? 0) * (1 + 0.24 * Math.sin((2 * (j % n) * TAU) / n));
      all.push({ side: [p[0], q[0]], ahead: [p[1] - wind * 0.8, q[1] - wind], out: Math.min(1, out) });
    }
    for (let i = 0; i < steps; i++) {
      const f = j + i * per;
      const ax = Math.max(-9000, Math.min(9000, second(xs, f))) - Math.max(-4000, Math.min(4000, second(ls, f, round("tilt")) * 40));
      const az = Math.max(-9000, Math.min(9000, second(zs, f)));
      const ay = second(ys, f);
      const spin = (between(ts, f + per, turns) - between(ts, f - per, turns)) / (2 * dt);
      const roll = (between(ls, f + per, round("tilt")) - between(ls, f - per, round("tilt"))) / (2 * dt);
      // (hanging loosely, or pressed down, as they go up and down)
      const weight = Math.max(0.25, Math.min(1.8, 1 + ay / G));
      swing(half, ax * 0.8 - roll * 60, az * 0.8, 150 * weight, 11, dt);
      swing(ends, ax - roll * 110, az, 74 * weight, 6.6, dt);
      const fly = Math.min(1.05, 0.013 * spin * spin) + 0.5 * Math.max(0, 0.7 - weight);
      out += (fly - out) * Math.min(1, dt / (fly > out ? 0.09 : 0.2));
    }
  }
  return all;
}

/** Seen from the way they face (in eighths of a turn, as motions are drawn). */
export function swayOf(l: Loose, facing: number): Sway {
  const a = facing * 45 * RAD;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const r = (v: number) => Math.round(v * 100) / 100;
  return { mid: r(l.side[0] * c + l.ahead[0] * s), tip: r(l.side[1] * c + l.ahead[1] * s), out: r(l.out), near: r(l.ahead[1] * c - l.side[1] * s) };
}

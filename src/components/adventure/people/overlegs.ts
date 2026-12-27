/**
 * Cloth that hangs from the hips (skirts, dresses, long coats) over legs that
 * aren't just standing there. Each side of it goes down from the hips the way
 * cloth does: straight down, unless a leg is in the way, and then along that
 * leg; its hem goes from one leg to the other. It's as long as it was cut, so
 * the further the legs go out the higher its hem is, and where there's no
 * more width in it, it rides up. Nothing hangs down between the legs, and no
 * leg comes through its side.
 */
import { clamp, lerp, smoothstep, type P } from "./canvas";
import { GROUND, along, hipLine, outward, wide, type Rig } from "./rig";

const STEP = 2;

export interface Hang {
  /** Half its width at a height on each side, when it hangs straight down. */
  gw: (y: number, side: number) => number;
  /** Where its hem is then. */
  hem: number;
  /** How much further round it goes than it measures lying flat on the body: a close one hardly, a full one by half and more. */
  full: number;
  /** Room between it and the legs. */
  ease: number;
}

/** The rig for drawing cloth that hangs over the legs: every place below the hips is where the cloth is now. (The same rig, if the legs aren't in its way.) */
export function overLegs(R: Rig, hang: Hang): Rig {
  if (R.seat) return R;
  const { m } = R;
  const y0 = m.waist + 3;
  // (its width is asked for thousands of times: once for each half unit is enough)
  const widths = new Map<number, number>();
  const widthAt = (k: number, side: number) => {
    const key = k * 3 + side + 1;
    let w = widths.get(key);
    if (w === undefined) widths.set(key, (w = hang.gw(k / 2, side)));
    return w;
  };
  const o: Hang = { ...hang, gw: (y, side) => { const k = Math.floor(y * 2); return lerp(widthAt(k, side), widthAt(k + 1, side), y * 2 - k); } };
  // what's in the way: the legs, as rows of rounds
  const rounds = R.legs.flatMap((leg) => {
    const [a, b, c] = leg.joints;
    const real = [m.knee - a[1], m.ankle - m.knee].map((v) => Math.max(20, v));
    const seen = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])];
    return Array.from({ length: 46 }, (_, i) => {
      const t = 0.1 + (i / 45) * 1.88;
      const q = along(leg.joints, t);
      const n = outward(leg, t);
      const [w1, w2] = [wide(leg.skin, t, 1), wide(leg.skin, t, 2)];
      const off = (w1 - w2) / 2;
      const k = clamp(seen[t < 1 ? 0 : 1] / real[t < 1 ? 0 : 1], 0.12, 1);
      return { x: q[0] + n[0] * off, y: q[1] + n[1] * off, r: (w1 + w2) / 2 + o.ease, k };
    });
  });
  // (and the hips themselves, where a leg takes them with it)
  for (const leg of R.legs) for (const q of hipLine(R, leg, leg.skin, 0).pts) if (q[1] > y0 - 4) rounds.push({ x: q[0] - leg.side * 8, y: q[1], r: 8 + o.ease * 0.8, k: 1 });
  const hit = (x: number, y: number) => rounds.find((c) => (x - c.x) ** 2 + (y - c.y) ** 2 < c.r * c.r);
  const rest = (s: number, v: number): P => R.T(s * o.gw(v, s), v);
  const n = Math.ceil((o.hem + 16 - y0) / STEP);
  if (n < 6) return R;
  const guide = (s: number): P[] => {
    const pts: P[] = [rest(s, y0)];
    let pushed = false;
    for (let i = 1; i <= n; i++) {
      const p = pts[i - 1];
      const [q0, q1] = [rest(s, y0 + (i - 1) * STEP), rest(s, y0 + i * STEP)];
      // (once a leg has pushed it out it hangs from there straight down; lying on the hips it keeps its flare)
      const out = pushed ? smoothstep((Math.hypot(p[0] - q0[0], p[1] - q0[1]) - 4) / 14) : 0;
      const d: P = [(q1[0] - q0[0]) * lerp(1, 0.25, out), q1[1] - q0[1]];
      let to: P = [p[0] + d[0], p[1] + d[1]];
      let by = hit(to[0], to[1]);
      if (by) {
        const k = by.k;
        for (let deg = 4; deg <= 164 && by; deg += 4) {
          const a = (-s * deg * Math.PI) / 180;
          const [c, sn] = [Math.cos(a), Math.sin(a)];
          to = [p[0] + (d[0] * c - d[1] * sn) * k, p[1] + (d[0] * sn + d[1] * c) * k];
          by = hit(to[0], to[1]);
        }
        // (inside a leg already: up out of it)
        if (by) to = [p[0], p[1] - STEP];
        pushed = true;
      }
      pts.push(to);
    }
    return pts;
  };
  const [L, G] = [guide(-1), guide(1)];
  // how far down the legs it gets: until it's stretched tight between them, or on the ground
  const at = (v: number) => clamp((v - y0) / STEP, 0, n);
  const pick = (pts: readonly P[], i: number): P => { const k = Math.min(n - 1, Math.floor(i)); return [lerp(pts[k][0], pts[k + 1][0], i - k), lerp(pts[k][1], pts[k + 1][1], i - k)]; };
  const [a0, b0] = [rest(-1, o.hem), rest(1, o.hem)];
  const most = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) * o.full;
  const floor = Math.max(...R.legs.map((l) => l.joints[2][1])) + (GROUND - m.ankle) - 7;
  // (never so far up that it's a belt: cloth gives a little)
  const least = Math.min(at(o.hem), at(Math.max(m.crotch + 20, lerp(m.hip, o.hem, 0.42))));
  let end = at(o.hem);
  for (let i = Math.ceil(least); i <= at(o.hem); i++) if (Math.hypot(G[i][0] - L[i][0], G[i][1] - L[i][1]) > most || Math.max(G[i][1], L[i][1]) > floor) { end = Math.max(least, i - 1); break; }
  const hip = at(m.hipTop + 6);
  const ride = (end - hip) / (at(o.hem) - hip);
  const moved = (pts: readonly P[], s: number) => {
    const raw = Array.from({ length: n + 1 }, (_, i): P => {
      const q = pick(pts, i <= hip ? i : Math.min(n, hip + (i - hip) * ride));
      const r = rest(s, y0 + i * STEP);
      return [q[0] - r[0], q[1] - r[1]];
    });
    // (cloth has no corners)
    let all = raw;
    for (let k = 0; k < 4; k++) all = all.map((q, i): P => (i === 0 ? [0, 0] : i === n ? q : [(all[i - 1][0] + q[0] * 2 + all[i + 1][0]) / 4, (all[i - 1][1] + q[1] * 2 + all[i + 1][1]) / 4]));
    return all;
  };
  const [ML, MR] = [moved(L, -1), moved(G, 1)];
  const far = Math.max(...[...ML, ...MR].map((q) => Math.hypot(q[0], q[1])));
  if (far < 0.6) return R;
  // the hem between the legs: a little lower in the middle while there's cloth to spare
  const [e0, e1] = [pick(L, end), pick(G, end)];
  const slack = clamp(1 - Math.hypot(e1[0] - e0[0], e1[1] - e0[1]) / most, 0, 1);
  const lift = -(pick(ML, at(o.hem))[1] + pick(MR, at(o.hem))[1]) / 2;
  // (and always down over the seat)
  const seat = R.T(0, m.crotch + 15)[1] - (R.T(0, o.hem)[1] - lift);
  const sag = Math.max(clamp(lift, 0, 26) * 0.34 * smoothstep(slack / 0.4), seat);
  /** How far the cloth at a place (its share of the half-width, its height when it hangs) has moved. */
  const shift = (a: number, v: number): P => {
    if (v <= y0) return [0, 0];
    const i = at(v);
    const [l, r] = [pick(ML, i), pick(MR, i)];
    const k = clamp((a + 1) / 2, -0.04, 1.04);
    return [lerp(l[0], r[0], k), lerp(l[1], r[1], k) + sag * (1 - a * a) * clamp((v - m.hip) / (o.hem - m.hip), 0, 1.2)];
  };
  const share = (x: number, y: number) => { const c = R.T(0, y); const u = x - c[0]; return u / (o.gw(y, u < 0 ? -1 : 1) || 1); };
  const to = (p: P, y: number): P => { if (y <= y0) return p; const d = shift(share(p[0], y), y); return [p[0] + d[0], p[1] + d[1]]; };
  // --- and back: from the page to where that bit of the cloth is when it hangs ---
  const cell = 3;
  const seen = new Map<number, P>();
  const key = (x: number, y: number) => Math.round(x / cell) * 4096 + Math.round(y / cell);
  for (let v = y0; v <= y0 + n * STEP; v += 1.5)
    for (let i = -22; i <= 22; i++) {
      const a = i / 20;
      const p = R.T(a * o.gw(v, a < 0 ? -1 : 1), v);
      const q = to(p, v);
      seen.set(key(q[0], q[1]), [a, v]);
    }
  const solve = (x: number, y: number): P => {
    let from: P | undefined;
    for (let r = 0; r < 5 && !from; r++) for (const [dx, dy] of r ? [[-r, 0], [r, 0], [0, -r], [0, r], [-r, -r], [r, r], [-r, r], [r, -r]] : [[0, 0]]) if ((from = seen.get(key(x + dx * cell, y + dy * cell)))) break;
    if (!from || y <= y0) return [x, y];
    let [a, v] = from;
    const place = (b: number, w: number): P => to(R.T(b * o.gw(w, b < 0 ? -1 : 1), w), w);
    for (let k = 0; k < 3; k++) {
      const p = place(a, v);
      const [pa, pv] = [place(a + 0.02, v), place(a, v + 0.5)];
      const [ax, ay, vx, vy] = [(pa[0] - p[0]) / 0.02, (pa[1] - p[1]) / 0.02, (pv[0] - p[0]) / 0.5, (pv[1] - p[1]) / 0.5];
      const det = ax * vy - ay * vx;
      if (Math.abs(det) < 1) break;
      const [ex, ey] = [x - p[0], y - p[1]];
      a = clamp(a + (ex * vy - ey * vx) / det, -1.3, 1.3);
      v = clamp(v + (ax * ey - ay * ex) / det, y0, y0 + n * STEP);
    }
    return R.T(a * o.gw(v, a < 0 ? -1 : 1), v);
  };
  // (asked for every pixel, but it changes smoothly: worked out on a grid, and blended in between)
  const GRID = 2.5;
  const nodes = new Map<number, P>();
  const node = (i: number, j: number): P => {
    const k = (i + 1024) * 4096 + j + 1024;
    let q = nodes.get(k);
    if (!q) nodes.set(k, (q = solve(i * GRID, j * GRID)));
    return q;
  };
  const un = (x: number, y: number): P => {
    if (y <= y0) return [x, y];
    const [gx, gy] = [x / GRID, y / GRID];
    const [i, j] = [Math.floor(gx), Math.floor(gy)];
    const [u, v] = [gx - i, gy - j];
    const [a, b, c, d] = [node(i, j), node(i + 1, j), node(i, j + 1), node(i + 1, j + 1)];
    return [lerp(lerp(a[0], b[0], u), lerp(c[0], d[0], u), v), lerp(lerp(a[1], b[1], u), lerp(c[1], d[1], u), v)];
  };
  return {
    ...R,
    T: (u, y) => to(R.T(u, y), y),
    C: (k, y) => to(R.C(k, y), y),
    F: (a, y, e) => to(R.F(a, y, e), y),
    un,
    pulled: { far, slack, ends: [e0, e1] },
  };
}

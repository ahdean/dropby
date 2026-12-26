/** More to wear on the ears, round the neck and on the wrists (extras.ts draws the first ones). */
import type { JewelP } from "@/lib/adventure/looks";
import { BASE, DEEP, LIGHT, LINE, SHADE, SHINE, lerp, oval, smooth, type Art, type Mask, type P, type Pt } from "./canvas";
import { M } from "./body";
import { fold } from "./cloth";
import { limbShape, on, type Arm, type Profile, type Rig } from "./rig";

const starAt = (q: P, r: number, turn = 0): P[] => Array.from({ length: 10 }, (_, i): P => { const a = turn - Math.PI / 2 + (i / 10) * Math.PI * 2; const d = i % 2 ? r * 0.46 : r; return [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d]; });
const pt = (q: P, sharp?: 1): Pt => [q[0], q[1], sharp] as unknown as Pt;
/** A small scallop shell, its hinge up. */
function shellAt(g: Art, q: P, r: number, mat: number = M.jewel) {
  const m = g.mask(smooth([pt([q[0] - r * 0.3, q[1] - r], 1), pt([q[0] + r * 0.3, q[1] - r], 1), pt([q[0] + r, q[1] + r * 0.1]), pt([q[0] + r * 0.62, q[1] + r * 0.86]), pt([q[0], q[1] + r * 1.06]), pt([q[0] - r * 0.62, q[1] + r * 0.86]), pt([q[0] - r, q[1] + r * 0.1])]));
  g.cast(m, 0.3, 0.8);
  g.paint(m, mat, { lineTone: DEEP });
  if (r * g.S > 4) for (const u of [-0.55, 0, 0.55]) g.shade(g.stroke([[q[0], q[1] - r * 0.7], [q[0] + u * r, q[1] + r * 0.8]], 0.5).and(m), mat, DEEP);
}

/** One earring at the lobe [x, y]; `z` is how square on that ear is. Says whether it drew one. */
export function moreEarrings(g: Art, kind: NonNullable<JewelP["ears"]>, x: number, y: number, z: number, side: number) {
  const hoop = (r: number, w: number, dy: number) => {
    const m = g.mask(oval(x, y + dy, r * 0.84 * z, r)).minus(g.mask(oval(x, y + dy, (r - w) * 0.84 * z, r - w)));
    g.paint(m, M.metal, { line: false });
    g.shade(m.where((px) => g.dx(px) > x + r * 0.3), M.metal, SHADE);
    g.shade(m.where((px, py) => g.dx(px) < x - r * 0.3 && g.dy(py) < y + dy), M.metal, SHINE);
  };
  const drop = (q: P, r: number, mat: number) => { const m = g.mask(oval(q[0], q[1], r * z, r)); g.paint(m, mat, { line: g.S > 1.7, lineTone: DEEP }); };
  switch (kind) {
    case "huggies": return hoop(2.7, 1.4, 1);
    case "bighoops": return hoop(8, 1.3, 7);
    case "cluster":
      for (const [dx, dy] of [[0, -2.4], [-1.5, -0.2], [1.5, -0.2], [0, 1.9]] as const) drop([x + dx * z, y + dy], 1.4, M.jewel);
      return;
    case "stars":
      g.paint(g.mask(starAt([x, y - 0.6], 2.8)), M.metal, { line: g.S > 1.7 });
      g.paint(g.stroke([[x, y + 1.6], [x, y + 5]], 0.6), M.metal, { line: false, tone: SHADE });
      g.paint(g.mask(starAt([x, y + 7], 2.3, 0.3)), M.metal, { line: g.S > 1.7 });
      return;
    case "shells":
      g.paint(g.stroke([[x, y - 1.4], [x, y + 2]], 0.8), M.metal, { line: false });
      return shellAt(g, [x, y + 4.6], 3 * z);
    case "chandelier": {
      g.paint(g.mask(oval(x, y - 1, 1.3, 1.3)), M.metal, { line: false });
      const m = g.mask(smooth([pt([x, y + 0.6], 1), pt([x + 3.4 * z, y + 5]), pt([x + 3 * z, y + 6.6], 1), pt([x - 3 * z, y + 6.6], 1), pt([x - 3.4 * z, y + 5])]));
      g.paint(m, M.metal, { lineTone: DEEP });
      g.paint(g.mask(oval(x, y + 4.4, 1.2 * z, 1.3)), M.accent, { line: false });
      for (const [u, l] of [[-2.7, 8.8], [0, 11], [2.7, 8.8]] as const) {
        g.paint(g.stroke([[x + u * z, y + 6.4], [x + u * z, y + l]], 0.6), M.metal, { line: false, tone: SHADE });
        drop([x + u * z, y + l + 0.6], 1.1, M.accent);
      }
      return;
    }
    case "tassels": {
      drop([x, y - 0.6], 1.5, M.metal);
      const m = g.mask([[x - 1.3 * z, y + 1.2], [x + 1.3 * z, y + 1.2], [x + 2.6 * z, y + 12], [x - 2.6 * z, y + 12]]);
      g.paint(m, M.accent, { lineTone: DEEP });
      if (g.S > 1.4) for (const u of [-0.9, 0.6]) g.shade(g.stroke([[x + u * z, y + 2.4], [x + u * 1.7 * z, y + 11.6]], 0.5).and(m), M.accent, DEEP);
      return;
    }
    case "cuffs": {
      // two rings high on the ear, and a stud
      for (const [dx, dy] of [[1.7, -8.6], [1.1, -5.4]] as const) g.paint(g.stroke([[x + side * (dx - 1.9) * z, y + dy], [x + side * dx * z, y + dy - 0.3]], 1.5), M.metal, { line: false, tone: LIGHT });
      g.paint(g.mask(oval(x, y - 1.4, 1.2, 1.2)), M.metal, { line: false });
      return;
    }
  }
}

type Tools = {
  /** A chain round the neck that hangs to `low`. */
  chain: (low: number, w?: number) => Pt[];
  lay: (pts: Pt[], w: number, mat?: number) => void;
  /** How far the middle is over to one side, turned. */
  c: number;
};
/** What's worn round the neck and lies on the clothes. */
export function moreNeckwear(g: Art, R: Rig, kind: NonNullable<JewelP["neck"]>, { chain, lay, c }: Tools) {
  const m = R.m;
  const n = R.neckW + 1;
  const T = (u: number, y: number, sharp?: 1): Pt => pt(R.T(u, y), sharp);
  /** Beads all along a chain. */
  const beads = (run: Pt[], r: number, mats: readonly number[], from = 0) => {
    let gone = r;
    let i = 0;
    for (let j = 1; j < run.length; j++) {
      const [a, b] = [run[j - 1], run[j]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (; gone <= len; gone += r * 1.9, i++) {
        const q: P = [lerp(a[0], b[0], gone / (len || 1)), lerp(a[1], b[1], gone / (len || 1))];
        if (i < from) continue;
        g.paint(g.mask(oval(q[0], q[1], r, r)), mats[i % mats.length], { line: g.S > 0.8, lineTone: DEEP });
      }
      gone -= len;
    }
  };
  const box = (q: P, w: number, h: number, mat: number, round = 0.7): Mask => {
    const b = g.mask(smooth([pt([q[0] - w, q[1] - h * round]), pt([q[0] - w * round, q[1] - h]), pt([q[0] + w * round, q[1] - h]), pt([q[0] + w, q[1] - h * round]), pt([q[0] + w, q[1] + h * round]), pt([q[0] + w * round, q[1] + h]), pt([q[0] - w * round, q[1] + h]), pt([q[0] - w, q[1] + h * round])]));
    g.cast(b, 0.5, 1.2);
    g.paint(b, mat);
    g.shade(g.away(b, w * 0.4, h * 0.3), mat, SHADE);
    return b;
  };
  switch (kind) {
    case "layers": {
      lay(chain(m.neck + 5), 1);
      lay(chain(m.neck + 14, 1.04), 0.8);
      lay(chain(m.neck + 24, 1.1), 0.8);
      const [a, b] = [R.T(c, m.neck + 15.4), R.T(c, m.neck + 26.6)];
      g.paint(g.mask(oval(a[0], a[1], 1.7, 1.7)), M.metal, { line: g.S > 1.4 });
      const bar = g.mask(oval(b[0], b[1], 2.4, 2.8));
      g.paint(bar, M.jewel, { lineTone: DEEP });
      return;
    }
    case "curb": {
      const run = chain(m.neck + 11, 1.05);
      const s = g.stroke(run as unknown as P[], 3);
      g.cast(s, 0, 1.2);
      g.paint(s, M.metal, { lineTone: DEEP });
      // the links
      if (g.S > 0.9) s.minus(g.rim(s)).each((x, y, i) => { if ((x * 2 + y) % Math.max(4, Math.round(2.6 * g.S)) === 0) { g.tone[i] = DEEP; g.tex[i] = 0; } });
      return;
    }
    case "beads":
      return beads(chain(m.neck + 18, 1.1), 1.7, [M.wood, M.wood, M.wood, M.accent]);
    case "bib": {
      // rows of stones, longer in the middle
      const run = chain(m.neck + 7);
      lay(run, 1.1);
      for (let i = -4; i <= 4; i++) {
        const u = i / 4.6;
        const y = m.neck + 6.4 - u * u * 8;
        const len = 11 * (1 - u * u);
        for (let d = 0; d < len; d += 3.4) { const q = R.T(c * (1 - Math.abs(u) * 0.4) + u * n * 1.06, y + 2 + d); const s = g.mask(oval(q[0], q[1], 1.6, 1.9)); g.paint(s, (i + d / 3.4) % 2 ? M.accent : M.jewel, { lineTone: DEEP }); }
      }
      return;
    }
    case "locket": {
      lay(chain(m.neck + 19, 1.08), 0.8);
      const q = R.T(c, m.neck + 22.6);
      const s = g.mask(oval(q[0], q[1], 3.4, 4));
      g.cast(s, 0.5, 1);
      g.paint(s, M.metal);
      g.shade(g.away(s, 1.2, 1.2), M.metal, SHADE);
      g.paint(g.mask(oval(q[0], q[1], 1.4, 1.8)), M.accent, { line: g.S > 1.7, lineTone: DEEP });
      return;
    }
    case "lariat": {
      lay(chain(m.neck + 13, 1.04), 0.8);
      const [a, b] = [R.T(c, m.neck + 13), R.T(c * 1.1, m.neck + 33)];
      lay([pt(a), pt(b)], 0.8);
      g.paint(g.mask(oval(a[0], a[1], 1.7, 1.7)), M.metal, { line: g.S > 1.4 });
      g.paint(g.mask(smooth([pt([b[0], b[1] - 1], 1), pt([b[0] + 1.8, b[1] + 3.2]), pt([b[0], b[1] + 5]), pt([b[0] - 1.8, b[1] + 3.2])])), M.jewel, { lineTone: DEEP });
      return;
    }
    case "shell": {
      const s = g.stroke(smooth([T(-n + 0.6, m.neck - 5.4), T(c * 0.6, m.neck + 0.6), T(n - 0.6, m.neck - 5.4)], false), 1.2);
      g.cast(s, 0, 0.8);
      g.paint(s, M.leather, { line: false, tone: SHADE });
      for (const u of [-0.62, -0.34, 0.34, 0.62]) { const q = R.T(c * 0.6 + u * n, m.neck + 0.6 - u * u * 7); g.paint(g.mask(oval(q[0], q[1], 1, 1)), M.jewel, { line: g.S > 1.7, lineTone: DEEP }); }
      const q = R.T(c * 0.8, m.neck + 3.4);
      return shellAt(g, q, 3.2);
    }
    case "arrowhead": {
      lay(chain(m.neck + 15, 1.05), 1.1, M.leather);
      const q = R.T(c, m.neck + 18);
      const s = g.mask([[q[0] - 1, q[1] - 2.4], [q[0] + 1, q[1] - 2.4], [q[0] + 3, q[1] + 0.4], [q[0], q[1] + 7], [q[0] - 3, q[1] + 0.4]]);
      g.cast(s, 0.5, 1);
      g.paint(s, M.ink, { tone: BASE });
      g.shade(g.stroke([[q[0], q[1] - 1.6], [q[0], q[1] + 5.6]], 0.8).and(s), M.ink, LIGHT);
      return;
    }
    case "whistle": {
      lay(chain(m.neck + 28, 1.1), 1.2, M.accent);
      const q = R.T(c, m.neck + 31);
      const s = g.mask(oval(q[0], q[1] + 1, 2.9, 2.9), [[q[0], q[1] - 1.8], [q[0] + 6.6, q[1] - 1.8], [q[0] + 6.6, q[1] + 0.8], [q[0], q[1] + 0.8]]);
      g.cast(s, 0.5, 1);
      g.paint(s, M.metal);
      g.paint(g.mask(oval(q[0], q[1] + 1, 1, 1)), M.ink, { line: false });
      return;
    }
    case "camera": {
      lay(chain(m.under - 2, 1.24), 2, M.leather);
      const q = R.T(c * 1.3, m.under + 4);
      const top = g.mask([[q[0] - 3.4, q[1] - 9], [q[0] + 3.4, q[1] - 9], [q[0] + 4.4, q[1] - 5], [q[0] - 4.4, q[1] - 5]]);
      g.paint(top, M.metal, { tone: BASE });
      const b = box(q, 11, 6.6, M.ink, 0.82);
      g.recolour(b.where((_x, y) => g.dy(y) < q[1] - 3.4), M.ink, M.metal);
      g.paint(g.mask(oval(q[0], q[1] + 0.6, 5, 5)), M.metal, { tone: SHADE });
      g.paint(g.mask(oval(q[0], q[1] + 0.6, 3.4, 3.4)), M.ink, { lineTone: LINE });
      g.shade(g.stroke([[q[0] - 1.6, q[1] - 0.4], [q[0] - 0.4, q[1] - 1.4]], 1.2), M.ink, SHINE);
      return;
    }
    case "bolo": {
      // a plaited cord with a clasp
      const tie = R.T(c, m.neck + 9);
      for (const s of [-1, 1]) {
        g.paint(g.stroke(smooth([T(s * (n - 0.4), m.neck - 5), T(s * n * 0.6 + c * 0.6, m.neck + 3), pt(tie)], false), 1.4), M.leather, { line: false, tone: SHADE });
        const end = R.T(c + s * 2.4, m.chest + (s > 0 ? 2 : 0));
        g.paint(g.stroke([tie, end], 1.3), M.leather, { line: false, tone: SHADE });
        g.paint(g.stroke([end, [end[0], end[1] + 3.6]], 1.7), M.metal, { lineTone: DEEP });
      }
      const s = g.mask(oval(tie[0], tie[1], 3.8, 3.4));
      g.cast(s, 0.4, 0.8);
      g.paint(s, M.metal);
      g.paint(g.mask(oval(tie[0], tie[1], 2.1, 1.9)), M.accent, { lineTone: DEEP });
      return;
    }
    case "tie": {
      const [w, end] = [R.sex === "m" ? 7 : 5.4, m.waist - 1];
      const shirt = g.where(M.inner);
      const open = shirt.where((x, y) => { const q = R.T(c, g.dy(y)); return g.dy(y) > m.neck + 4 && g.dy(y) < m.chest + 8 && Math.abs(g.dx(x) - q[0]) < 2; });
      const lies = open.x1 >= 0 ? shirt : null; // (under a jacket, only on the shirt)
      const blade = g.mask([R.T(c - 2.2, m.neck + 5), R.T(c + 2.2, m.neck + 5), R.T(c * 1.2 + w * 0.62, lerp(m.neck, end, 0.6)), R.T(c * 1.2 + w * 0.8, end - 6), R.T(c * 1.2, end + 1), R.T(c * 1.2 - w * 0.8, end - 6), R.T(c * 1.2 - w * 0.62, lerp(m.neck, end, 0.6))]);
      const b = lies ? blade.and(lies.or(g.where(M.skin))) : blade;
      g.cast(b, 0.6, 1.4);
      g.paint(b, M.accent);
      g.shade(g.away(b, 2.4, 0), M.accent, SHADE);
      if (g.S > 0.8) for (let y = m.neck + 12; y < end; y += 8) g.recolour(g.stroke([R.T(c - 9, y + 5), R.T(c + 9, y - 5)], 1.8).and(b), M.accent, M.jewel);
      const knot = g.mask([R.T(c - 3.4, m.neck - 0.4), R.T(c + 3.4, m.neck - 0.4), R.T(c + 2.4, m.neck + 6), R.T(c - 2.4, m.neck + 6)]);
      g.cast(knot, 0.4, 1);
      g.paint(knot, M.accent);
      return;
    }
    case "silkscarf": {
      // a small square folded and knotted at the side
      const s = -(Math.sign(R.turn) || 1);
      const band = g.mask(smooth([T(-n - 0.6, m.neck - 12, 1), T(c * 0.5, m.neck - 7), T(n + 0.6, m.neck - 12, 1), T(n + 2.4, m.neck - 4, 1), T(c * 0.6, m.neck + 3), T(-n - 2.4, m.neck - 4, 1)]));
      g.cast(band, 0.5, 1.4);
      g.paint(band, M.accent);
      g.shade(g.away(band, 4, 1), M.accent, SHADE);
      const q = R.T(s * n * 0.62 + c * 0.6, m.neck - 1.4);
      for (const [dx, dy, w] of [[s * 7.6, 11, 3], [s * 1, 13, 3.2]] as const) {
        const t = g.mask(smooth([pt([q[0] - 1, q[1]], 1), pt([q[0] + dx * 0.5 + w, q[1] + dy * 0.5]), pt([q[0] + dx + w, q[1] + dy], 1), pt([q[0] + dx - w * 0.6, q[1] + dy + 2.4], 1), pt([q[0] + dx * 0.4 - w * 0.6, q[1] + dy * 0.6])]));
        g.cast(t, 0.5, 1.2);
        g.paint(t, M.accent);
        g.shade(g.away(t, 1.4, 1), M.accent, SHADE);
        g.recolour(g.stroke([[q[0] + dx + w, q[1] + dy - 1.6], [q[0] + dx - w, q[1] + dy + 0.8]], 1.1).and(t), M.accent, M.jewel);
      }
      g.recolour(g.stroke(smooth([T(-n - 2, m.neck - 6), T(c * 0.6, m.neck + 0.8), T(n + 2, m.neck - 6)], false), 1).and(band), M.accent, M.jewel);
      fold(g, band, M.accent, R.T(-n, m.neck - 8), R.T(c + 3, m.neck - 1), -2, 1.6);
      const knot = g.mask(oval(q[0], q[1], 2.9, 2.6));
      g.paint(knot, M.accent);
      return;
    }
    case "neckphones": {
      // headphones resting round the neck
      const band = g.stroke(smooth([T(-n - 5, m.neck + 1), T(-n - 3.4, m.neck - 7), T(-n + 1, m.neck - 11)], false), 3.4).or(g.stroke(smooth([T(n + 5, m.neck + 1), T(n + 3.4, m.neck - 7), T(n - 1, m.neck - 11)], false), 3.4)).minus(g.mask([R.T(-n + 0.6, m.neck - 14), R.T(n - 0.6, m.neck - 14), R.T(n - 0.6, m.neck - 4), R.T(-n + 0.6, m.neck - 4)]));
      g.paint(band, M.ink, { tone: BASE });
      for (const s of [-1, 1]) {
        const q = R.T(s * (n + 1.6) + c * 0.8, m.neck + 6);
        const cup = g.mask(oval(q[0], q[1], 5.6, 7.4, s * 0.42));
        g.cast(cup, 0.8, 1.8);
        g.paint(cup, M.accent);
        g.shade(g.away(cup, 2.4, 2.4), M.accent, SHADE);
        g.paint(g.mask(oval(q[0], q[1], 3, 4.4, s * 0.42)), M.ink, { lineTone: LINE, tone: BASE });
      }
      return;
    }
  }
}

/** What's on a wrist: `near` is the arm we see best, which wears things that come singly. */
export function moreWrist(g: Art, arm: Arm, kind: NonNullable<JewelP["wrist"]>, near: boolean) {
  if (!near && kind !== "sweatbands" && kind !== "bangles") return;
  const ring = (a: number, b: number, mat: number, ease = 0.8, line = true): Mask => {
    const prof: Profile = arm.skin.map(([t, u, v]) => [t, u + ease, v + ease] as const);
    const m = g.mask(limbShape(arm, prof, a, b));
    g.cast(m, 0.3, 0.8);
    g.paint(m, mat, { line, lineTone: DEEP });
    g.shade(g.away(m, 1.6, 0), mat, SHADE);
    return m;
  };
  switch (kind) {
    case "bangles":
      for (const [t, mat] of near ? [[1.78, M.metal], [1.83, M.accent], [1.88, M.metal], [1.93, M.jewel]] as const : [[1.9, M.metal]] as const) ring(t, t + 0.032, mat, 1.3);
      return;
    case "cuff": {
      const m = ring(1.8, 1.94, M.metal, 1);
      const q = on(arm, 1.87, 0.6);
      g.shade(g.stroke([on(arm, 1.82, -2), on(arm, 1.92, -2)], 1).and(m), M.metal, SHINE);
      g.paint(g.mask(oval(q[0], q[1], 1.7, 1.7)), M.accent, { lineTone: DEEP });
      return;
    }
    case "beads":
      for (const [t, mat] of [[1.86, M.wood], [1.93, M.accent]] as const) for (const u of [-3.4, -1.7, 0, 1.7, 3.4]) {
        const q = on(arm, t + (Math.abs(u) > 2 ? -0.008 : 0), u);
        if (g.S > 0.7) g.paint(g.mask(oval(q[0], q[1], 1.15, 1.15)), u === 0 ? M.jewel : mat, { lineTone: DEEP });
        else g.paint(g.mask(oval(q[0], q[1], 1.2, 1.2)), mat, { line: false });
      }
      return;
    case "links": {
      const m = ring(1.89, 1.935, M.metal, 1);
      m.each((x, y, i) => { if (g.tone[i] !== LINE && (x + y) % 3 === 0) g.tone[i] = DEEP; });
      return;
    }
    case "strap": {
      ring(1.8, 1.95, M.leather, 0.8);
      for (const t of [1.83, 1.9]) { const q = on(arm, t, 0.4); g.paint(g.mask([[q[0] - 1.6, q[1] - 1], [q[0] + 1.6, q[1] - 1], [q[0] + 1.6, q[1] + 1], [q[0] - 1.6, q[1] + 1]]), M.metal, { line: g.S > 1.7 }); }
      return;
    }
    case "smart": {
      ring(1.87, 1.965, M.accent, 0.8);
      const q = on(arm, 1.915, 0.6);
      const face = g.mask(smooth([pt([q[0] - 3, q[1] - 2.6]), pt([q[0] - 2.2, q[1] - 3.4]), pt([q[0] + 2.2, q[1] - 3.4]), pt([q[0] + 3, q[1] - 2.6]), pt([q[0] + 3, q[1] + 2.6]), pt([q[0] + 2.2, q[1] + 3.4]), pt([q[0] - 2.2, q[1] + 3.4]), pt([q[0] - 3, q[1] + 2.6])]));
      g.paint(face, M.ink);
      g.paint(g.stroke([[q[0] - 1.2, q[1] - 0.8], [q[0] + 1.2, q[1] - 0.8]], 0.8), M.glow, { line: false });
      g.paint(g.stroke([[q[0] - 1.2, q[1] + 1], [q[0] + 0.4, q[1] + 1]], 0.7), M.jewel, { line: false });
      return;
    }
    case "sweatbands": {
      const m = ring(1.72, 1.94, M.accent, 1.3);
      g.recolour(g.stroke([on(arm, 1.83, -9), on(arm, 1.835, 0), on(arm, 1.83, 9)], 1.4).and(m), M.accent, M.jewel);
      return;
    }
    case "corsage": {
      ring(1.9, 1.94, M.jewel, 0.8);
      const q = on(arm, 1.91, 0.4);
      for (const a of [0.4, 2.8]) g.paint(g.mask(oval(q[0] + Math.cos(a) * 4.4, q[1] + Math.sin(a) * 2.4, 3, 1.5, a)), M.leaf, { lineTone: DEEP });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; g.paint(g.mask(oval(q[0] + Math.cos(a) * 2, q[1] + Math.sin(a) * 2, 1.9, 1.9)), M.petal, { lineTone: DEEP }); }
      g.paint(g.mask(oval(q[0], q[1], 1.1, 1.1)), M.metal, { line: false });
      return;
    }
  }
}

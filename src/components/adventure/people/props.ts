/**
 * Things in people's hands while they do something (src/lib/adventure/motions.ts):
 * a book, a controller, a fork, a mug… drawn over the coloured picture in
 * colours of their own, with a darker line round them.
 */
import type { PropId } from "@/lib/adventure/motions";
import { add, mixP, oval, type P } from "./canvas";
import type { Rig } from "./rig";

/** A shape of a thing held: its outline and colour (a line if `w` is given). */
export interface PropShape {
  pts: P[];
  c: string;
  w?: number;
  /** No line round it. */
  bare?: boolean;
}

const box = (c: P, w: number, h: number, turn = 0): P[] =>
  ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as P[]).map(([x, y]) => [c[0] + x * Math.cos(turn) - y * Math.sin(turn), c[1] + x * Math.sin(turn) + y * Math.cos(turn)]);
const disc = (c: P, r: number, ry = r): P[] => oval(c[0], c[1], r, ry);

/** The middle of someone's own right hand and their left: a little past the wrist, the way the forearm points. */
export function handsOf(R: Rig): readonly [P, P] {
  const hand = (arm: Rig["arms"][number]): P => {
    const [, e, w] = arm.joints;
    const d = Math.hypot(w[0] - e[0], w[1] - e[1]) || 1;
    const k = Math.min(1, d / 24);
    return add(w, [((w[0] - e[0]) / d) * 10 * k, ((w[1] - e[1]) / d) * 10 * k]);
  };
  const [right, left] = R.rear ? [R.arms[1], R.arms[0]] : [R.arms[0], R.arms[1]];
  return [hand(right), hand(left)];
}

/** The things someone holds, back to front. */
export function propShapes(R: Rig, prop: PropId): PropShape[] {
  const [r, l] = handsOf(R);
  const mid = mixP(r, l, 0.5);
  const mouth = R.H(R.yaw * 9, 80);
  const lean = R.yaw * 0.14;
  switch (prop) {
    case "book": {
      const c: P = [mid[0], mid[1] - 5];
      const wing = (s: number): P[] => [[c[0], c[1] - 9], [c[0] + s * 19, c[1] - 13 + s * lean * 20], [c[0] + s * 19, c[1] + 10 + s * lean * 20], [c[0], c[1] + 14]];
      const pages = (s: number): P[] => [[c[0], c[1] - 10], [c[0] + s * 17, c[1] - 15 + s * lean * 20], [c[0] + s * 17, c[1] - 11 + s * lean * 20], [c[0], c[1] - 7]];
      return [{ pts: pages(-1), c: "#f7f1e2" }, { pts: pages(1), c: "#fffaf0" }, { pts: wing(-1), c: "#b8433c" }, { pts: wing(1), c: "#9c3431" }, { pts: [[c[0], c[1] - 8], [c[0], c[1] + 13]], c: "#7c2626", w: 1.6, bare: true }, { pts: box([c[0] - 10, c[1] - 2], 9, 5, -lean), c: "#f2c94c", bare: true }];
    }
    case "pad": {
      const c: P = [mid[0], mid[1] - 1];
      return [
        { pts: [[c[0] - 12, c[1] - 5], [c[0] + 12, c[1] - 5], [c[0] + 16, c[1] + 6], [c[0] + 10, c[1] + 8], [c[0] + 6, c[1] + 4], [c[0] - 6, c[1] + 4], [c[0] - 10, c[1] + 8], [c[0] - 16, c[1] + 6]], c: "#e8e6ee" },
        { pts: disc([c[0] - 7, c[1] - 0.6], 2.2), c: "#3a3a44", bare: true },
        { pts: disc([c[0] + 6, c[1] - 1.6], 1.8), c: "#e0484a", bare: true },
        { pts: disc([c[0] + 10, c[1] + 0.8], 1.8), c: "#3f86d8", bare: true },
      ];
    }
    case "fork":
    case "spoon": {
      const to = mixP(r, mouth, 0.5);
      const far = Math.hypot(mouth[0] - r[0], mouth[1] - r[1]);
      const d: P = far > 1 ? [(mouth[0] - r[0]) / far, (mouth[1] - r[1]) / far] : [0, -1];
      const tip: P = far < 30 ? to : add(r, [d[0] * 15, d[1] * 15]);
      const out: PropShape[] = [{ pts: [r, tip], c: "#d9dbe4", w: 2.4 }, { pts: disc(tip, 3.4), c: prop === "fork" ? "#e8963a" : "#f4efe2" }];
      if (prop === "spoon") out.unshift({ pts: [[l[0] - 11, l[1] - 7], [l[0] + 11, l[1] - 7], [l[0] + 6, l[1] + 4], [l[0] - 6, l[1] + 4]], c: "#5a9ad0" }, { pts: disc([l[0], l[1] - 7], 10.4, 3.2), c: "#e8963a" });
      return out;
    }
    case "mug":
      return [{ pts: disc([r[0] + 8, r[1] - 3], 4.4), c: "#f4efe6" }, { pts: disc([r[0] + 8, r[1] - 3], 2), c: "#c9bfae", bare: true }, { pts: box([r[0] + 1, r[1] - 3], 12, 13), c: "#f4efe6" }, { pts: box([r[0] + 1, r[1] - 1], 12, 3), c: "#4a8ad0", bare: true }];
    case "popcorn": {
      const c: P = [l[0] - 1, l[1] - 5];
      const bucket: P[] = [[c[0] - 11, c[1] - 9], [c[0] + 11, c[1] - 9], [c[0] + 8, c[1] + 11], [c[0] - 8, c[1] + 11]];
      return [
        ...[[-7, -11], [0, -13], [7, -11], [-3, -9], [4, -9]].map(([x, y]) => ({ pts: disc([c[0] + x, c[1] + y], 4.4), c: "#fff1c4" })),
        { pts: bucket, c: "#fffaf4" },
        ...[-6.5, 0, 6.5].map((x) => ({ pts: [[c[0] + x, c[1] - 7], [c[0] + x * 0.76, c[1] + 9]] as P[], c: "#d8433f", w: 3, bare: true })),
        { pts: disc(mixP(r, mouth, 0.12), 2.6), c: "#fff1c4" },
      ];
    }
    case "ladle":
      return [{ pts: [add(r, [-2, -9]), add(r, [7, 20])], c: "#b07a45", w: 3 }, { pts: disc(add(r, [8, 22]), 4.6, 3.6), c: "#b07a45" }];
    case "brush":
      return [{ pts: [add(r, [-3, 8]), add(r, [4, -13])], c: "#c8924f", w: 2.6 }, { pts: disc(add(r, [5, -16]), 2.8, 4), c: "#d8433f" }];
    case "sponge":
      return [{ pts: box(add(r, [2, 3]), 15, 8, 0.2), c: "#f5d04c" }, { pts: disc(add(r, [-6, -2]), 3.6), c: "#ffffffcc", bare: true }, { pts: disc(add(r, [8, -4]), 2.8), c: "#ffffffcc", bare: true }];
    case "toothbrush":
      return [{ pts: [add(r, [-4, 3]), mouth], c: "#48b0c8", w: 2.6 }, { pts: disc(mouth, 3.6, 2.8), c: "#ffffff", bare: true }];
    case "dumbbells":
      return [r, l].flatMap((q) => [{ pts: box(q, 21, 3), c: "#b8bac4" }, ...[-9, 9].map((x) => ({ pts: box([q[0] + x, q[1]], 6, 13), c: "#3a3a46" }))]);
    case "can":
      return [{ pts: [add(r, [9, 6]), add(r, [23, -2])], c: "#4f9fb0", w: 3.4 }, { pts: box(add(r, [2, 9]), 18, 14), c: "#5fb3c4" }, { pts: [add(r, [-5, 3]), add(r, [0, -3]), add(r, [8, 3])], c: "#3f8595", w: 2 }, ...[[25, 5], [28, 12], [24, 18], [30, 21]].map(([x, y]) => ({ pts: disc(add(r, [x, y]), 1.5, 2.4), c: "#8fd4f4", bare: true }))];
    case "phone":
      return [{ pts: box(add(r, [0, -5]), 9, 16, lean), c: "#26262e" }, { pts: box(add(r, [0, -6]), 6.4, 11, lean), c: "#8cc6f2", bare: true }];
  }
}

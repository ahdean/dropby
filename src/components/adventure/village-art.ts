/**
 * Pictures of the village: every building and field as a little 3D model
 * standing on its map tile, in the same shapes as the things in a lot
 * (lot/models.ts), drawn at an angle by lot/render.ts.
 *
 * A map tile is 16 × 16 units (x across to the right, y down to the left on
 * screen; z up). The faces we see are the tops, the fronts (+y) and the right
 * sides (+x). The models are drawn in the order written, so each is written
 * back to front: things further back (smaller x + y) and lower first.
 *
 * Adding a building or field kind: add its model here (the tests check that
 * every one has one).
 */
import type { BuildingId } from "@/lib/adventure/town";
import type { FieldKind } from "@/lib/adventure/village";

// --- Shapes ----------------------------------------------------------------------------------

type P2 = [number, number];
type P3 = [number, number, number];
const n = (v: number) => String(Math.round(v * 100) / 100);
const J = (...parts: (string | false | null | undefined | (string | false | null | undefined)[])[]): string =>
  parts
    .flat()
    .filter((x): x is string => Boolean(x))
    .join("|");
const range = (count: number) => Array.from({ length: count }, (_, i) => i);

const box = (x: number, y: number, z: number, w: number, d: number, h: number, c: string) => `b ${n(x)} ${n(y)} ${n(z)} ${n(w)} ${n(d)} ${n(h)} ${c}`;
const cyl = (x: number, y: number, z: number, r: number, h: number, c: string) => `c ${n(x)} ${n(y)} ${n(z)} ${n(r)} ${n(h)} ${c}`;
const cone = (x: number, y: number, z: number, r: number, h: number, c: string) => `k ${n(x)} ${n(y)} ${n(z)} ${n(r)} ${n(h)} ${c}`;
const ball = (x: number, y: number, z: number, r: number, c: string) => `s ${n(x)} ${n(y)} ${n(z)} ${n(r)} ${c}`;
const oval = (x: number, y: number, z: number, rx: number, ry: number, c: string) => `e ${n(x)} ${n(y)} ${n(z)} ${n(rx)} ${n(ry)} ${c}`;
const flat = (pts: P2[], z: number, c: string) => `p ${pts.map(([a, b]) => `${n(a)},${n(b)}`).join(" ")} ${n(z)} ${c}`;
const quad = (pts: P3[], c: string) => `q ${pts.map((p) => p.map(n).join(",")).join(" ")} ${c}`;
const line = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, c: string, w = 0.5) => `l ${n(x1)} ${n(y1)} ${n(z1)} ${n(x2)} ${n(y2)} ${n(z2)} ${c} ${n(w)}`;
/** A flat rectangle on a front face (at depth y), and on a right face (at x). */
const front = (x: number, y: number, z: number, w: number, h: number, c: string) => `f ${n(x)} ${n(y)} ${n(z)} ${n(w)} ${n(h)} ${c}`;
const frontRound = (x: number, y: number, z: number, w: number, h: number, c: string) => `fe ${n(x)} ${n(y)} ${n(z)} ${n(w)} ${n(h)} ${c}`;
const side = (x: number, y: number, z: number, d: number, h: number, c: string) => `g ${n(x)} ${n(y)} ${n(z)} ${n(d)} ${n(h)} ${c}`;
const glow = (x: number, y: number, z: number, r: number) => `* ${n(x)} ${n(y)} ${n(z)} ${n(r)}`;
/** A square of ground. */
const ground = (x0: number, y0: number, x1: number, y1: number, c: string, z = 0.02) => flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, c);

// --- Colours ----------------------------------------------------------------------------------

const C = {
  shadow: "#0000002e",
  grass: "#8fc46a",
  grassDark: "#6fa850",
  lawn: "#a6d27a",
  dirt: "#b8946a",
  dirtDark: "#8a6a4a",
  path: "#d9c9a3",
  stone: "#b4b0a6",
  stoneDark: "#86827a",
  stoneLight: "#d8d4ca",
  brick: "#b5563f",
  plaster: "#f0e4c4",
  white: "#f6f1e6",
  wood: "#a8743f",
  woodDark: "#6a4428",
  woodLight: "#c89a62",
  red: "#b8452f",
  blue: "#4a6fa8",
  teal: "#3f8f8a",
  green: "#4f8a3a",
  slate: "#5a6274",
  thatch: "#d6b25c",
  gold: "#f2c94c",
  glass: "#bfe6ff",
  water: "#5aa6dc",
  waterLight: "#9fd2f2",
  leaf: "#4f9a3a",
  leafDark: "#3f7a32",
  leafLight: "#6bbf59",
  pink: "#f2a8c0",
  purple: "#9a6ad0",
  cyan: "#6fe0e8",
  sand: "#e8d49a",
};

// --- Pieces ------------------------------------------------------------------------------------

/** A round tree: shadow, trunk and a leafy crown. */
const tree = (x: number, y: number, s = 1, leaf = C.leaf) =>
  J(
    oval(x, y, 0.05, 2.6 * s, 2.6 * s, C.shadow),
    cyl(x, y, 0, 0.6 * s, 5 * s, C.woodDark),
    ball(x, y, 6.5 * s, 3 * s, leaf),
    ball(x - 0.9 * s, y - 0.9 * s, 8 * s, 1.7 * s, C.leafLight),
  );

/** A pointed fir tree. */
const fir = (x: number, y: number, s = 1) =>
  J(oval(x, y, 0.05, 2.2 * s, 2.2 * s, C.shadow), cyl(x, y, 0, 0.5 * s, 2.5 * s, C.woodDark), cone(x, y, 2 * s, 2.6 * s, 5 * s, C.leafDark), cone(x, y, 5 * s, 2 * s, 4.5 * s, C.leaf), cone(x, y, 8 * s, 1.3 * s, 3.5 * s, C.leafLight));

const bush = (x: number, y: number, r = 1.4, c = C.leaf) => J(oval(x, y, 0.05, r * 1.1, r * 1.1, C.shadow), ball(x, y, r * 0.8, r, c));
const flower = (x: number, y: number, c: string, h = 1.6) => J(line(x, y, 0, x, y, h, C.leafDark, 0.25), ball(x, y, h + 0.3, 0.55, c));
const rock = (x: number, y: number, r = 1.2) => J(ball(x, y, r * 0.5, r, C.stone), ball(x - r * 0.3, y - r * 0.3, r * 0.9, r * 0.45, C.stoneLight));
const crate = (x: number, y: number, s = 1.6) => J(box(x, y, 0, s, s, s, C.woodLight), line(x, y + s, 0, x + s, y + s, s, C.woodDark, 0.2));
const barrel = (x: number, y: number) => J(cyl(x, y, 0, 0.9, 2.2, C.wood), cyl(x, y, 0.6, 0.95, 0.25, C.woodDark), cyl(x, y, 1.5, 0.95, 0.25, C.woodDark));
const lantern = (x: number, y: number, h = 4) => J(line(x, y, 0, x, y, h, C.woodDark, 0.35), box(x - 0.45, y - 0.45, h, 0.9, 0.9, 1, C.gold), glow(x, y, h + 0.5, 1.5));
const flag = (x: number, y: number, z: number, c: string, h = 5) => J(line(x, y, z, x, y, z + h, C.woodDark, 0.3), front(x, y, z + h - 2, 2.6, 1.8, c));
const smoke = (x: number, y: number, z: number) => J(ball(x, y, z + 1.5, 0.8, "#e8e8e8aa"), ball(x + 0.6, y - 0.4, z + 3.2, 1.1, "#e8e8e899"), ball(x + 1.4, y - 0.8, z + 5.2, 1.4, "#eeeeee77"));

/** A window with a frame (on a front face at depth y, or a right face at x). */
const windowFront = (x: number, y: number, z: number, w = 1.6, h = 2) => J(front(x - 0.25, y + 0.01, z - 0.25, w + 0.5, h + 0.5, C.woodDark), front(x, y + 0.02, z, w, h, C.glass), front(x + w / 2 - 0.1, y + 0.03, z, 0.2, h, C.woodDark));
const windowSide = (x: number, y: number, z: number, d = 1.6, h = 2) => J(side(x + 0.01, y - 0.25, z - 0.25, d + 0.5, h + 0.5, C.woodDark), side(x + 0.02, y, z, d, h, C.glass), side(x + 0.03, y + d / 2 - 0.1, z, 0.2, h, C.woodDark));
const doorFront = (x: number, y: number, w = 2, h = 3.6, c = C.woodDark) => J(front(x - 0.3, y + 0.01, 0, w + 0.6, h + 0.3, C.stoneDark), front(x, y + 0.02, 0, w, h, c), front(x + w - 0.6, y + 0.03, h / 2, 0.3, 0.3, C.gold));

/** A gable roof from height z over x…x+w, y…y+d: the ridge runs across (along x), the slopes face front and back. */
function gableX(x: number, y: number, w: number, d: number, z: number, h: number, roof: string, gable: string, o = 0.9) {
  const m = y + d / 2;
  const front: P3[] = [
    [x - o, y + d + o, z - 0.5],
    [x + w + o, y + d + o, z - 0.5],
    [x + w + o, m, z + h],
    [x - o, m, z + h],
  ];
  return J(
    quad(
      [
        [x - o, y - o, z - 0.5],
        [x + w + o, y - o, z - 0.5],
        [x + w + o, m, z + h],
        [x - o, m, z + h],
      ],
      roof,
    ),
    quad(
      [
        [x + w, y, z],
        [x + w, y + d, z],
        [x + w, m, z + h],
        [x + w, m, z + h],
      ],
      gable,
    ),
    quad(front, roof),
    // Rows of shingles.
    range(3).map((i) => {
      const t = (i + 1) / 4;
      const yy = y + d + o - t * (d / 2 + o);
      const zz = z - 0.5 + t * (h + 0.5);
      return line(x - o, yy, zz, x + w + o, yy, zz, "#00000033", 0.2);
    }),
    line(x - o, m, z + h, x + w + o, m, z + h, "#00000055", 0.45),
  );
}

/** A gable roof whose ridge runs front to back (along y): the slopes face left and right, the gable faces front. */
function gableY(x: number, y: number, w: number, d: number, z: number, h: number, roof: string, gable: string, o = 0.9) {
  const m = x + w / 2;
  return J(
    quad(
      [
        [x - o, y - o, z - 0.5],
        [x - o, y + d + o, z - 0.5],
        [m, y + d + o, z + h],
        [m, y - o, z + h],
      ],
      roof,
    ),
    quad(
      [
        [x, y + d, z],
        [x + w, y + d, z],
        [m, y + d, z + h],
        [m, y + d, z + h],
      ],
      gable,
    ),
    quad(
      [
        [x + w + o, y - o, z - 0.5],
        [x + w + o, y + d + o, z - 0.5],
        [m, y + d + o, z + h],
        [m, y - o, z + h],
      ],
      roof,
    ),
    range(3).map((i) => {
      const t = (i + 1) / 4;
      const xx = x + w + o - t * (w / 2 + o);
      const zz = z - 0.5 + t * (h + 0.5);
      return line(xx, y - o, zz, xx, y + d + o, zz, "#00000033", 0.2);
    }),
  );
}

/** A four-sided roof up to a point. */
function hip(x: number, y: number, w: number, d: number, z: number, h: number, roof: string, o = 0.9) {
  const A: P3 = [x - o, y - o, z - 0.5];
  const B: P3 = [x + w + o, y - o, z - 0.5];
  const Cc: P3 = [x + w + o, y + d + o, z - 0.5];
  const D: P3 = [x - o, y + d + o, z - 0.5];
  const T: P3 = [x + w / 2, y + d / 2, z + h];
  return J(quad([A, B, T, T], roof), quad([D, A, T, T], roof), quad([D, Cc, T, T], roof), quad([Cc, B, T, T], roof));
}

/** A plain building: walls, a roof, a door at the front and windows. */
function house(o: { x: number; y: number; w: number; d: number; h: number; wall: string; roof: string; roofH?: number; along?: "x" | "y"; door?: number; chimney?: boolean; winFront?: number[]; winSide?: number[] }) {
  const { x, y, w, d, h, wall, roof } = o;
  const rh = o.roofH ?? 5;
  return J(
    oval(x + w / 2 + 1, y + d / 2 + 1, 0.04, w / 2 + 2, d / 2 + 2, C.shadow),
    box(x, y, 0, w, d, h, wall),
    o.chimney && box(x + w * 0.2, y + d * 0.25, h, 1.4, 1.4, rh + 1.5, C.brick),
    o.along === "y" ? gableY(x, y, w, d, h, rh, roof, wall) : gableX(x, y, w, d, h, rh, roof, wall),
    o.chimney && smoke(x + w * 0.2 + 0.7, y + d * 0.25 + 0.7, h + rh + 1.5),
    doorFront(x + (o.door ?? w / 2 - 1), y + d),
    (o.winFront ?? []).map((wx) => windowFront(x + wx, y + d, h * 0.45)),
    (o.winSide ?? []).map((wy) => windowSide(x + w, y + wy, h * 0.45)),
  );
}

// --- Buildings ----------------------------------------------------------------------------------

export const BUILDING_ART: Record<BuildingId, string> = {
  house: J(
    house({ x: 2.5, y: 2.5, w: 9, d: 7.5, h: 7, wall: C.plaster, roof: C.red, chimney: true, door: 3.5, winFront: [1, 6.6], winSide: [1.2, 4.8] }),
    // A little garden fence and flowers in front.
    line(1.5, 12.5, 1.2, 13.5, 12.5, 1.2, C.white, 0.35),
    range(7).map((i) => line(1.5 + i * 2, 12.5, 0, 1.5 + i * 2, 12.5, 1.6, C.white, 0.35)),
    flower(3, 11.4, C.pink),
    flower(4.2, 11.6, C.gold),
    flower(10, 11.4, C.purple),
    flower(11.2, 11.6, C.pink),
    bush(13.4, 4, 1.3),
  ),
  warehouse: J(
    house({ x: 1.8, y: 2.5, w: 11.5, d: 8, h: 7.5, wall: C.wood, roof: "#7a4a2a", roofH: 4.5, door: 4 }),
    front(5.8, 10.52, 0, 3.6, 5, C.woodDark),
    line(5.8, 10.55, 0, 9.4, 10.55, 5, C.woodLight, 0.3),
    line(9.4, 10.55, 0, 5.8, 10.55, 5, C.woodLight, 0.3),
    windowSide(13.3, 4.5, 4, 2, 1.6),
    crate(13.6, 9.8),
    crate(13.8, 11.6, 1.3),
    barrel(3, 13),
    barrel(4.8, 13.4),
  ),
  sawmill: J(
    oval(8, 8, 0.04, 7, 6, C.shadow),
    ground(1.5, 1.5, 14.5, 14.5, "#c8a878"),
    // A log pile at the back.
    range(3).map((i) => line(2.5, 3 + i * 1.6, 1, 2.5 + 9, 3 + i * 1.6, 1, C.wood, 1.4)),
    range(2).map((i) => line(3.3, 3.8 + i * 1.6, 2.4, 3.3 + 8, 3.8 + i * 1.6, 2.4, C.woodLight, 1.4)),
    // An open shed on posts.
    [
      [3, 7],
      [12, 7],
    ].map(([px, py]) => box(px, py, 0, 0.6, 0.6, 6, C.woodDark)),
    box(5, 9, 0, 6, 2.4, 2.4, C.woodLight),
    frontRound(6.2, 10.3, 2.4, 3.6, 3.6, C.stoneLight),
    frontRound(7.3, 10.32, 3.5, 1.4, 1.4, C.stoneDark),
    [
      [3, 12.4],
      [12, 12.4],
    ].map(([px, py]) => box(px, py, 0, 0.6, 0.6, 6, C.woodDark)),
    gableX(2.6, 6.6, 10.4, 6.8, 6, 3, C.red, C.woodLight, 0.6),
    // Sawdust and a stump with an axe.
    oval(13.5, 13.5, 0.06, 1.4, 1, "#e8d4a8"),
    cyl(2.5, 13.5, 0, 1, 1.4, C.wood),
    line(2.5, 13.5, 1.4, 3.6, 12.6, 3, C.woodDark, 0.3),
  ),
  weaver: J(
    house({ x: 2.5, y: 2, w: 8.5, d: 7, h: 6.5, wall: C.white, roof: C.blue, door: 3, winFront: [6], winSide: [2.5] }),
    // A loom outside, and balls of wool.
    box(11.8, 9.5, 0, 0.4, 0.4, 4, C.woodDark),
    box(11.8, 13, 0, 0.4, 0.4, 4, C.woodDark),
    line(12, 9.7, 3.8, 12, 13.2, 3.8, C.woodDark, 0.4),
    range(6).map((i) => line(12, 10 + i * 0.55, 1, 12, 10 + i * 0.55, 3.8, ["#e06a6a", "#f2c94c", "#6ab0e0", "#e06a6a", "#9a6ad0", "#6bbf59"][i], 0.25)),
    ball(4, 12, 1, 1, "#e06a6a"),
    ball(6, 12.8, 0.9, 0.9, C.gold),
    ball(8, 12.2, 1, 1, "#6ab0e0"),
    ball(9.6, 13.2, 0.8, 0.8, C.purple),
  ),
  apiary: J(
    house({ x: 2, y: 2, w: 7, d: 6, h: 6, wall: C.plaster, roof: C.thatch, door: 2.5, winSide: [2] }),
    // Hives in a row, and flowers.
    range(3).map((i) => J(box(10.5, 3 + i * 3.8, 0, 2.6, 2.4, 1, C.woodDark), box(10.7, 3.2 + i * 3.8, 1, 2.2, 2, 1.2, C.gold), box(10.7, 3.2 + i * 3.8, 2.2, 2.2, 2, 1.2, C.white), box(10.5, 3 + i * 3.8, 3.4, 2.6, 2.4, 0.4, C.wood))),
    flower(3, 10.5, C.pink),
    flower(4.5, 11.2, C.purple),
    flower(6, 10.6, C.gold),
    flower(3.6, 12.6, C.white),
    flower(5.4, 13, C.pink),
    flower(7.4, 12.4, C.purple),
    ball(9, 9.5, 5, 0.3, "#2b2321"),
    ball(8, 11, 4, 0.3, "#2b2321"),
  ),
  gemcutter: J(
    house({ x: 2.5, y: 2.5, w: 8, d: 7, h: 6, wall: C.stone, roof: C.slate, door: 2.5, chimney: true, winSide: [2.5] }),
    // Crystals glittering, and an anvil.
    cone(12.5, 4.5, 0, 1, 4, C.purple),
    cone(13.4, 5.6, 0, 0.7, 2.6, C.cyan),
    cone(11.8, 5.8, 0, 0.6, 2.2, C.cyan),
    glow(12.6, 5, 3, 2),
    box(11, 10.5, 0, 1.2, 1.2, 1.6, C.stoneDark),
    box(10.4, 10.7, 1.6, 2.6, 0.8, 0.7, "#55555e"),
    cone(4.5, 12.5, 0, 0.8, 2.6, C.purple),
    cone(5.6, 13.2, 0, 0.6, 1.8, C.pink),
    glow(5, 12.8, 2, 1.4),
  ),
  cottage: J(
    house({ x: 3, y: 3, w: 8.5, d: 7, h: 5.5, wall: C.white, roof: C.thatch, roofH: 6, door: 3.3, winFront: [0.8, 6.3], winSide: [2.6] }),
    tree(13, 3.5, 0.8),
    bush(2, 12),
    flower(4.5, 12.2, C.pink),
    flower(5.5, 12.6, C.gold),
    flower(9.5, 12.4, C.pink),
    // A path to the door.
    flat(
      [
        [6.2, 10],
        [8.2, 10],
        [8.4, 15],
        [6, 15],
      ],
      0.05,
      C.path,
    ),
  ),
  well: J(
    ground(2, 2, 14, 14, C.lawn),
    oval(8, 8, 0.05, 4.5, 4.5, C.shadow),
    cyl(8, 8, 0, 3.4, 3, C.stone),
    oval(8, 8, 3.02, 2.6, 2.6, "#2a3a4a"),
    oval(8, 8, 3.03, 2, 2, C.water),
    box(4.4, 7.6, 0, 0.8, 0.8, 7.5, C.woodDark),
    line(4.8, 8, 6.4, 11.2, 8, 6.4, C.woodDark, 0.5),
    cyl(8, 8, 4.4, 0.6, 1.2, C.wood),
    line(8, 8, 4.4, 8, 8, 6.4, "#55555e", 0.15),
    box(10.8, 7.6, 0, 0.8, 0.8, 7.5, C.woodDark),
    gableY(4, 6.4, 8, 3.2, 7.5, 2.5, C.red, C.woodDark, 0.5),
    cyl(12, 12, 0, 0.8, 1.4, C.wood),
    flower(3, 12.5, C.gold),
    flower(4, 13.2, C.pink),
  ),
  garden: J(
    ground(1.5, 1.5, 14.5, 14.5, C.lawn),
    // Hedges round the back and side, beds of flowers, sunflowers and a path.
    box(1.5, 1.5, 0, 13, 1.4, 2.2, C.leafDark),
    box(1.5, 2.9, 0, 1.4, 11.6, 2.2, C.leafDark),
    flat(
      [
        [7, 3],
        [9, 3],
        [9, 14.5],
        [7, 14.5],
      ],
      0.05,
      C.path,
    ),
    box(3.5, 3.5, 0, 3, 4, 0.6, C.dirtDark),
    box(10, 3.5, 0, 3, 4, 0.6, C.dirtDark),
    range(3).map((i) => J(line(4.3 + (i % 2), 4.3 + i * 1.2, 0.6, 4.3 + (i % 2), 4.3 + i * 1.2, 6, C.leafDark, 0.3), ball(4.3 + (i % 2), 4.3 + i * 1.2, 6.4, 1, C.gold), ball(4.3 + (i % 2), 4.3 + i * 1.2, 6.4, 0.45, C.woodDark))),
    range(6).map((i) => flower(10.6 + (i % 3) * 0.9, 4 + Math.floor(i / 3) * 1.8, [C.pink, C.purple, "#e06a6a"][i % 3], 1.4)),
    box(3.5, 9.5, 0, 3, 4, 0.6, C.dirtDark),
    range(6).map((i) => flower(4 + (i % 3) * 0.9, 10 + Math.floor(i / 3) * 1.8, [C.gold, C.white, C.pink][i % 3], 1.2)),
    box(10, 9.5, 0, 3, 4, 0.6, C.dirtDark),
    range(4).map((i) => ball(10.8 + (i % 2) * 1.4, 10.4 + Math.floor(i / 2) * 1.8, 1.2, 0.7, "#e06a6a")),
    // A little bench.
    box(13.2, 8, 1.2, 1.2, 3, 0.4, C.wood),
    box(13.2, 8.2, 0, 0.3, 0.3, 1.2, C.woodDark),
    box(13.2, 10.6, 0, 0.3, 0.3, 1.2, C.woodDark),
  ),
  library: J(
    oval(8, 8, 0.04, 7.5, 7, C.shadow),
    box(1.5, 12, 0, 13, 2.2, 0.6, C.stoneLight),
    box(2, 2, 0, 12, 9, 8, C.stoneLight),
    gableX(2, 2, 12, 9, 8, 4, C.blue, C.stoneLight),
    // Columns in front of the walls.
    range(4).map((i) => J(cyl(3.6 + i * 2.9, 11.6, 0.6, 0.55, 7.4, C.white), box(3 + i * 2.9, 11, 7.6, 1.2, 1.2, 0.5, C.white))),
    front(2, 12.2, 8, 12, 0.9, C.white),
    front(6.8, 11.02, 0, 2.4, 4.2, C.woodDark),
    windowSide(14, 3.5, 3, 1.4, 3),
    windowSide(14, 7, 3, 1.4, 3),
    // A stack of books by the steps.
    box(1.2, 13.8, 0, 1.6, 1.2, 0.5, "#c9453b"),
    box(1.3, 13.8, 0.5, 1.4, 1.1, 0.5, C.blue),
    box(1.2, 13.8, 1, 1.5, 1.2, 0.5, C.leaf),
  ),
  yard: J(
    ground(1.5, 1.5, 14.5, 14.5, "#d8c08a"),
    // A fence round the back, a straw dummy, a target and a weapon rack.
    line(1.5, 1.5, 1.6, 14.5, 1.5, 1.6, C.wood, 0.4),
    line(1.5, 1.5, 1.6, 1.5, 14.5, 1.6, C.wood, 0.4),
    range(7).map((i) => line(1.5 + i * 2.15, 1.5, 0, 1.5 + i * 2.15, 1.5, 2.2, C.woodDark, 0.4)),
    range(6).map((i) => line(1.5, 3.65 + i * 2.15, 0, 1.5, 3.65 + i * 2.15, 2.2, C.woodDark, 0.4)),
    box(10, 3, 0, 4, 0.6, 3.6, C.woodDark),
    range(3).map((i) => line(10.6 + i * 1.3, 3.7, 0.4, 10.6 + i * 1.3, 3.7, 4.6, "#a3a3ab", 0.25)),
    oval(5, 6, 0.05, 1.6, 1.6, C.shadow),
    line(5, 6, 0, 5, 6, 6.5, C.woodDark, 0.4),
    cyl(5, 6, 2.6, 1.1, 2.8, C.thatch),
    line(3.4, 6, 4.4, 6.6, 6, 4.4, C.woodDark, 0.35),
    ball(5, 6, 6.6, 0.9, C.thatch),
    box(9.5, 9.8, 0, 0.4, 0.4, 3, C.woodDark),
    frontRound(8.4, 10.4, 3, 3.4, 3.4, C.white),
    frontRound(9.05, 10.42, 3.65, 2.1, 2.1, "#c9453b"),
    frontRound(9.65, 10.44, 4.25, 0.9, 0.9, C.gold),
    oval(4, 12.5, 0.06, 1.4, 1.4, C.shadow),
    line(3, 12, 0.1, 5, 13, 0.1, C.woodDark, 0.4),
  ),
  forge: J(
    oval(8, 8, 0.04, 7, 6.5, C.shadow),
    box(2, 2.5, 0, 9, 8, 6, C.brick),
    box(3, 3.2, 6, 2, 2, 8, C.stoneDark),
    gableX(2, 2.5, 9, 8, 6, 4, C.slate, C.brick),
    smoke(4, 4.2, 14.2),
    front(5, 10.52, 0, 3.6, 4, "#2b2321"),
    glow(6.8, 10.6, 1.6, 3),
    front(5.6, 10.54, 0.6, 2.4, 1.2, "#f2a43a"),
    windowSide(11, 4.5, 3, 1.4, 1.4),
    // The anvil, a water barrel and a rack of tools.
    box(12, 11, 0, 1.2, 1.2, 1.6, C.stoneDark),
    box(11.4, 11.2, 1.6, 2.6, 0.8, 0.8, "#55555e"),
    barrel(3, 13),
    oval(3, 13, 2.22, 0.75, 0.75, C.water),
    line(13.8, 6, 0, 13.8, 6, 3, C.woodDark, 0.3),
    line(13.8, 6, 3, 13.8, 7, 2.2, "#55555e", 0.4),
  ),
  tower: J(
    oval(8.5, 8.5, 0.04, 5, 5, C.shadow),
    box(4.5, 4.5, 0, 7, 7, 14, C.stone),
    range(3).map((i) => line(4.5, 11.5, 3.5 + i * 4, 11.5, 11.5, 3.5 + i * 4, "#00000022", 0.25)),
    range(3).map((i) => line(11.5, 4.5, 3.5 + i * 4, 11.5, 11.5, 3.5 + i * 4, "#00000022", 0.25)),
    box(4, 4, 14, 8, 8, 1.2, C.stoneLight),
    // Battlements.
    range(4).map((i) => box(4 + i * 2.2, 11.2, 15.2, 1.2, 0.8, 1.2, C.stoneLight)),
    range(3).map((i) => box(11.2, 4 + i * 2.6, 15.2, 0.8, 1.2, 1.2, C.stoneLight)),
    cone(8, 8, 15.2, 3.6, 6, C.red),
    flag(8, 8, 21, C.gold, 3.5),
    windowFront(7, 11.5, 9, 1.6, 2.4),
    windowSide(11.5, 7.2, 9, 1.6, 2.4),
    doorFront(7, 11.5, 2, 3.6),
  ),
  shrine: J(
    ground(2, 2, 14, 14, "#d8d0c0"),
    // A little shrine at the back, a red gate at the front, and lanterns.
    box(4.5, 2.5, 0, 7, 5, 1, C.stoneLight),
    box(5.5, 3, 1, 5, 4, 4, C.woodLight),
    front(7, 7.02, 1, 2, 3, "#2b2321"),
    gableX(5.5, 3, 5, 4, 5, 3, "#3a3a44", C.woodLight, 1.2),
    lantern(3.5, 9, 3),
    lantern(12.5, 9, 3),
    flat(
      [
        [7, 7.5],
        [9, 7.5],
        [9, 15],
        [7, 15],
      ],
      0.05,
      C.stoneLight,
    ),
    box(5, 12, 0, 0.9, 0.9, 8, C.red),
    box(10.2, 12, 0, 0.9, 0.9, 8, C.red),
    box(4.4, 11.9, 6.2, 7.3, 1.1, 0.7, C.red),
    box(3.6, 11.7, 8, 8.9, 1.5, 0.9, "#2b2321"),
  ),
  market: J(
    ground(1.5, 1.5, 14.5, 14.5, C.path),
    // Two stalls with striped awnings, crates of fruit.
    ...[
      [2, 2.5, C.red],
      [9, 2.5, C.blue],
    ].map(([sx, sy, c]) =>
      J(
        box(+sx, +sy, 0, 5, 3.5, 2.4, C.woodLight),
        box(+sx, +sy, 0, 0.4, 0.4, 5.5, C.woodDark),
        box(+sx + 4.6, +sy, 0, 0.4, 0.4, 5.5, C.woodDark),
        range(5).map((i) => ball(+sx + 0.8 + i * 0.9, +sy + 2.6, 2.8, 0.45, ["#e06a6a", C.gold, C.leafLight, "#f2a43a", C.purple][i])),
        range(5).map((i) => quad([[+sx + i, +sy - 0.3, 5.5], [+sx + i + 1, +sy - 0.3, 5.5], [+sx + i + 1, +sy + 4.4, 4.2], [+sx + i, +sy + 4.4, 4.2]], i % 2 ? C.white : String(c))),
      ),
    ),
    crate(3, 10),
    range(3).map((i) => ball(3.4 + i * 0.5, 10.6, 1.8, 0.4, "#e06a6a")),
    crate(5, 11),
    range(3).map((i) => ball(5.4 + i * 0.5, 11.6, 1.8, 0.4, C.gold)),
    barrel(11, 11),
    crate(12.4, 12.2, 1.3),
    flag(8, 9, 0, C.gold, 6),
  ),
  bakery: J(
    house({ x: 2, y: 2.5, w: 9.5, d: 7.5, h: 6.5, wall: "#f2d8b0", roof: "#c06a3a", chimney: true, door: 2, winFront: [6], winSide: [2] }),
    // A bench of loaves outside, and a sign.
    box(12.5, 8, 0, 2, 4, 2, C.wood),
    range(3).map((i) => oval(13.5, 8.8 + i * 1.2, 2.1, 0.8, 0.45, "#d89a4a")),
    flag(4.2, 11.5, 0, "#f2d8b0", 4.5),
    oval(5.5, 11.5, 3.3, 0.8, 0.4, "#d89a4a"),
  ),
  school: J(
    oval(8, 8, 0.04, 7, 6.5, C.shadow),
    box(1.8, 3, 0, 12, 7.5, 6.5, C.brick),
    gableX(1.8, 3, 12, 7.5, 6.5, 3.5, C.slate, C.brick),
    // The bell tower.
    box(6.4, 5.4, 9, 3, 3, 4, C.white),
    front(7.2, 8.42, 10.2, 1.4, 2, "#2b2321"),
    ball(7.9, 8.4, 11, 0.6, C.gold),
    hip(6.4, 5.4, 3, 3, 13, 3, C.slate, 0.4),
    doorFront(6.8, 10.5, 2.2, 3.8),
    windowFront(3, 10.5, 2.6, 1.8, 2.2),
    windowFront(10.6, 10.5, 2.6, 1.8, 2.2),
    windowSide(13.8, 4.5, 2.6, 1.6, 2.2),
    flag(13.6, 12.5, 0, C.blue, 6.5),
    // A ball and a hopscotch on the path.
    ball(3, 13, 0.5, 0.5, "#e06a6a"),
    range(3).map((i) => ground(6 + i * 1.3, 12.5, 7.1 + i * 1.3, 13.6, C.white, 0.06)),
  ),
  stables: J(
    oval(8, 8, 0.04, 7, 6.5, C.shadow),
    box(1.8, 2, 0, 12, 6, 5, C.wood),
    gableX(1.8, 2, 12, 6, 5, 3.5, C.red, C.wood),
    // Stall doors, a horse, hay bales and a trough.
    range(3).map((i) => J(front(2.8 + i * 3.8, 8.02, 0, 2.6, 3.2, C.woodDark), front(2.8 + i * 3.8, 8.03, 1.6, 2.6, 0.3, C.woodLight))),
    oval(8, 11, 0.05, 2.6, 1.2, C.shadow),
    box(6.5, 10.4, 1.8, 3.6, 1.4, 1.8, "#8a5a3a"),
    range(4).map((i) => box(6.6 + (i % 2) * 3.1, 10.5 + Math.floor(i / 2) * 1, 0, 0.4, 0.4, 1.8, "#6a4428")),
    box(9.4, 10.5, 3, 1, 1.2, 2.2, "#8a5a3a"),
    box(9.9, 10.5, 4.6, 1.6, 1.2, 1, "#8a5a3a"),
    line(6.6, 11.1, 3.4, 5.8, 11.1, 2, "#2b2321", 0.3),
    box(2, 11, 0, 2.2, 1.6, 1.6, C.thatch),
    box(2.2, 12.6, 0, 2.2, 1.6, 1.6, C.thatch),
    box(12, 11.5, 0, 2.5, 1.2, 1, C.woodDark),
    ground(12.1, 11.6, 14.4, 12.6, C.water, 1.02),
  ),
  bathhouse: J(
    ground(1.5, 1.5, 14.5, 14.5, C.stoneLight),
    // A wooden bath house at the back, and a steaming pool of hot water.
    box(2, 2, 0, 7, 5.5, 5, C.woodLight),
    gableX(2, 2, 7, 5.5, 5, 3, "#3a3a44", C.woodLight, 1),
    front(4.5, 7.52, 0, 2, 3, "#e8e0d0"),
    cyl(10.5, 10, 0, 4, 0.9, C.stone),
    oval(10.5, 10, 0.92, 3.3, 3.3, "#6ad0d8"),
    oval(10.5, 10, 0.93, 2.2, 2.2, "#8ae0e8"),
    rock(6.4, 12.8, 1.1),
    rock(14, 6, 0.9),
    ball(9.5, 9.5, 2.6, 1.2, "#ffffff88"),
    ball(11.2, 10.4, 4, 1.5, "#ffffff66"),
    ball(10.2, 9.6, 5.8, 1.7, "#ffffff44"),
  ),
  townhall: J(
    oval(8, 8, 0.04, 7.5, 7, C.shadow),
    box(1.5, 11.5, 0, 13, 2.5, 0.6, C.stoneLight),
    box(1.5, 2.5, 0, 13, 9, 7, C.white),
    gableX(1.5, 2.5, 13, 9, 7, 3, C.teal, C.white),
    // The clock tower in the middle.
    box(6, 5, 7, 4, 4, 7, C.white),
    frontRound(6.6, 9.02, 10.4, 2.8, 2.8, C.gold),
    frontRound(6.9, 9.04, 10.7, 2.2, 2.2, C.white),
    line(8, 9.06, 11.8, 8, 9.06, 12.6, "#2b2321", 0.2),
    line(8, 9.06, 11.8, 8.6, 9.06, 11.8, "#2b2321", 0.2),
    hip(6, 5, 4, 4, 14, 4, C.teal, 0.5),
    flag(8, 7, 17.5, C.red, 3),
    range(4).map((i) => cyl(2.8 + i * 3.4, 11.8, 0.6, 0.5, 6.4, C.stoneLight)),
    front(6.6, 11.52, 0, 2.8, 4, C.woodDark),
    windowSide(14.5, 4, 3, 1.6, 2.4),
    windowSide(14.5, 7.6, 3, 1.6, 2.4),
  ),
  observatory: J(
    oval(8, 8, 0.04, 6, 6, C.shadow),
    box(3, 3, 0, 10, 10, 1, C.stoneLight),
    cyl(8, 8, 1, 4.5, 7, C.white),
    ball(8, 8, 8, 4.4, "#8a9ab8"),
    // The telescope, through a slit in the dome.
    line(8.5, 9.5, 10, 11.5, 12, 14, "#55555e", 1.2),
    cyl(11.6, 12.1, 13.6, 0.7, 0.9, C.gold),
    front(7, 12.52, 1, 2, 3.4, C.woodDark),
    windowSide(12.5, 7, 4, 1.2, 1.6),
    range(3).map((i) => ball(3 + i * 0.4, 12.5 + i, 0.4, 0.15, C.gold)),
    glow(13, 3, 12, 1),
    ball(13, 3, 12, 0.3, "#fff8c0"),
  ),
  park: J(
    ground(1.5, 1.5, 14.5, 14.5, C.lawn),
    // Trees, a winding path, a bench and a lamp.
    flat(
      [
        [1.5, 9],
        [6, 7.2],
        [10, 8],
        [14.5, 6],
        [14.5, 8],
        [10, 10],
        [6, 9.2],
        [1.5, 11],
      ],
      0.05,
      C.path,
    ),
    tree(4, 4, 0.9),
    tree(10, 3.6, 1),
    lantern(8, 6, 5),
    box(4, 11.5, 1.2, 3.2, 1.1, 0.4, C.wood),
    box(4, 12.4, 1.6, 3.2, 0.3, 1.4, C.wood),
    box(4.2, 11.6, 0, 0.3, 0.3, 1.2, C.woodDark),
    box(6.8, 11.6, 0, 0.3, 0.3, 1.2, C.woodDark),
    bush(12.5, 11.5, 1.6, C.leafLight),
    flower(10, 12.5, C.pink),
    flower(10.8, 13.2, C.gold),
    tree(13.2, 13.4, 0.7),
  ),
  fountain: J(
    ground(1.5, 1.5, 14.5, 14.5, C.stoneLight),
    oval(8, 8, 0.06, 6, 6, C.path),
    cyl(8, 8, 0, 5, 1.6, C.stone),
    oval(8, 8, 1.62, 4.3, 4.3, C.water),
    oval(8, 8, 1.63, 3, 3, C.waterLight),
    cyl(8, 8, 1.6, 0.8, 4, C.stoneLight),
    cyl(8, 8, 5.6, 2, 0.6, C.stone),
    oval(8, 8, 6.22, 1.6, 1.6, C.water),
    cyl(8, 8, 6.2, 0.4, 1.8, C.stoneLight),
    // Water falling.
    ball(8, 8, 8.6, 0.8, "#bfe6ffcc"),
    line(6.4, 8, 6, 5.4, 8, 1.8, "#bfe6ffaa", 0.4),
    line(9.6, 8, 6, 10.6, 8, 1.8, "#bfe6ffaa", 0.4),
    line(8, 9.6, 6, 8, 10.6, 1.8, "#bfe6ffaa", 0.4),
    flower(2.5, 13, C.pink),
    flower(13.5, 2.6, C.gold),
    bush(13.4, 13.4, 1),
    bush(2.6, 2.6, 1),
  ),
  statue: J(
    ground(1.5, 1.5, 14.5, 14.5, C.lawn),
    oval(8, 8, 0.05, 5, 5, C.path),
    box(5.5, 5.5, 0, 5, 5, 1, C.stoneLight),
    box(6.3, 6.3, 1, 3.4, 3.4, 3.2, C.stone),
    front(6.8, 9.72, 2, 2.4, 1, C.gold),
    // A hero in stone, sword raised.
    cyl(7.4, 8, 4.2, 0.45, 3, C.stoneLight),
    cyl(8.6, 8, 4.2, 0.45, 3, C.stoneLight),
    cyl(8, 8, 7, 1.2, 3.2, C.stoneLight),
    ball(8, 8, 11, 0.9, C.stoneLight),
    line(9.1, 8, 9.5, 10, 8, 13, C.stoneLight, 0.45),
    line(10, 8, 13, 10.4, 8, 15.4, "#e8e8f0", 0.3),
    bush(3, 3, 1.1),
    bush(13, 13, 1.1),
    bush(3, 13, 1.1),
    bush(13, 3, 1.1),
  ),
  castle: J(
    oval(8, 8, 0.04, 8, 8, C.shadow),
    // Walls, the keep, four corner towers.
    cyl(2.5, 2.5, 0, 1.8, 9, C.stone),
    cone(2.5, 2.5, 9, 2.1, 4, C.blue),
    box(2.5, 1.5, 0, 11, 1.4, 6, C.stone),
    box(1.5, 2.5, 0, 1.4, 11, 6, C.stone),
    cyl(13.5, 2.5, 0, 1.8, 9, C.stone),
    cone(13.5, 2.5, 9, 2.1, 4, C.blue),
    cyl(2.5, 13.5, 0, 1.8, 9, C.stone),
    cone(2.5, 13.5, 9, 2.1, 4, C.blue),
    box(5, 5, 0, 6, 6, 13, C.stoneLight),
    range(3).map((i) => box(5 + i * 2.3, 10.4, 13, 1.2, 0.6, 1.2, C.stoneLight)),
    range(3).map((i) => box(10.4, 5 + i * 2.3, 13, 0.6, 1.2, 1.2, C.stoneLight)),
    windowFront(7.2, 11, 8, 1.6, 2.4),
    windowSide(11, 7.2, 8, 1.6, 2.4),
    flag(8, 8, 14, C.red, 5),
    box(13.1, 2.5, 0, 1.4, 11, 6, C.stone),
    box(2.5, 13.1, 0, 11, 1.4, 6, C.stone),
    range(5).map((i) => box(2.6 + i * 2.2, 13.9, 6, 1.1, 0.6, 1, C.stone)),
    range(5).map((i) => box(13.9, 2.6 + i * 2.2, 6, 0.6, 1.1, 1, C.stone)),
    front(6.6, 14.52, 0, 2.8, 4, C.woodDark),
    front(6.6, 14.54, 3.4, 2.8, 0.4, "#55555e"),
    cyl(13.5, 13.5, 0, 1.8, 9, C.stone),
    cone(13.5, 13.5, 9, 2.1, 4, C.blue),
    flag(13.5, 13.5, 13, C.gold, 3),
  ),
  university: J(
    oval(8, 8, 0.04, 7.5, 7.5, C.shadow),
    box(1.5, 2, 0, 13, 9.5, 7.5, "#d8c8a8"),
    gableX(1.5, 2, 13, 9.5, 7.5, 3, C.slate, "#d8c8a8"),
    // The dome and its lantern.
    cyl(8, 6.5, 9, 2.6, 2, "#d8c8a8"),
    ball(8, 6.5, 11, 2.6, C.teal),
    cyl(8, 6.5, 13.4, 0.6, 1.6, C.gold),
    range(5).map((i) => J(windowFront(2.6 + i * 2.5, 11.5, 4.4, 1.2, 2), windowFront(2.6 + i * 2.5, 11.5, 1, 1.2, 2))),
    front(7, 11.54, 0, 2, 3.4, C.woodDark),
    windowSide(14.5, 4, 3, 1.6, 3),
    windowSide(14.5, 7.6, 3, 1.6, 3),
    // A graduate's cap on the lawn.
    box(3, 13, 0, 1.4, 1.4, 0.4, "#2b2321"),
    line(3.7, 13.7, 0.4, 4.6, 14.2, 0, C.gold, 0.15),
    tree(13.5, 13.5, 0.6),
  ),
  harbor: J(
    // Water, a pier, a boat with a sail, and crates on the quay.
    ground(1.5, 1.5, 14.5, 8, "#c8b890"),
    ground(1.5, 8, 14.5, 14.5, C.water, 0.03),
    range(4).map((i) => line(2 + i * 3.4, 10 + (i % 2), 0.05, 3.6 + i * 3.4, 10 + (i % 2), 0.05, C.waterLight, 0.3)),
    box(1.5, 7, 0, 13, 1.2, 1, C.stone),
    box(9.5, 7.8, 0.6, 2.5, 6.7, 0.5, C.wood),
    range(3).map((i) => box(9.6 + (i % 2) * 2, 9 + i * 2, -1, 0.4, 0.4, 1.6, C.woodDark)),
    crate(2.5, 3),
    crate(4.2, 3.6),
    barrel(6.5, 4),
    box(11, 2.5, 0, 3, 3, 3, C.woodLight),
    gableX(11, 2.5, 3, 3, 3, 1.6, C.red, C.woodLight, 0.4),
    // The boat.
    oval(5, 11.5, 0.04, 3.2, 1.8, "#00000022"),
    box(2.8, 10.6, 0.1, 4.6, 2, 1.4, "#8a5a3a"),
    box(3.2, 10.9, 1.5, 3.8, 1.4, 0.2, C.woodLight),
    line(5, 11.6, 1.5, 5, 11.6, 9, C.woodDark, 0.35),
    quad(
      [
        [5.1, 11.6, 2.5],
        [5.1, 11.6, 8.6],
        [7.6, 11.6, 2.5],
        [7.6, 11.6, 2.5],
      ],
      C.white,
    ),
    front(5.1, 11.62, 8.2, 1.4, 0.9, C.red),
    // An anchor and a gull.
    ball(13, 12.5, 2.5, 0.3, C.white),
  ),
  colosseum: J(
    oval(8, 8, 0.04, 7.5, 7.5, C.shadow),
    cyl(8, 8, 0, 6.5, 6, C.stoneLight),
    oval(8, 8, 6.02, 5.2, 5.2, C.stone),
    oval(8, 8, 6.03, 4, 4, C.sand),
    // Rows of arches round the front.
    range(5).map((i) => {
      const a = Math.PI * (0.1 + i * 0.2);
      return J(front(8 + Math.cos(a) * 6.3 - 0.5, 8 + Math.sin(a) * 6.3 + 0.01, 0.4, 1, 2.2, "#6a6a72"), front(8 + Math.cos(a) * 6.3 - 0.45, 8 + Math.sin(a) * 6.3 + 0.02, 3.4, 0.9, 1.8, "#6a6a72"));
    }),
    range(4).map((i) => {
      const a = Math.PI * (-0.4 + i * 0.2);
      return side(8 + Math.cos(a) * 6.3 + 0.01, 8 + Math.sin(a) * 6.3 - 0.5, 0.4, 1, 2.2, "#6a6a72");
    }),
    flag(3.5, 3.5, 6, C.red, 3),
    flag(12.5, 3.5, 6, C.gold, 3),
  ),
  oldoak: J(
    ground(1.5, 1.5, 14.5, 14.5, C.lawn),
    oval(8, 8, 0.05, 7, 7, C.shadow),
    // Roots, a thick trunk, a huge crown and a swing.
    line(8, 8, 0.5, 4.5, 10, 0, C.woodDark, 1),
    line(8, 8, 0.5, 11.5, 9.5, 0, C.woodDark, 1),
    line(8, 8, 0.5, 8.5, 12, 0, C.woodDark, 1),
    cyl(8, 8, 0, 1.8, 9, "#5a3a22"),
    line(8, 8, 7, 3, 9, 10, "#5a3a22", 1.1),
    ball(7, 6, 15, 5.5, C.leafDark),
    ball(4, 8.5, 12, 3.8, C.leaf),
    ball(11.5, 7, 13, 4.2, C.leaf),
    ball(8.4, 10, 11.6, 3.6, C.leaf),
    ball(6.5, 5.5, 18.5, 3.2, C.leafLight),
    ball(10, 9.5, 15, 2.4, C.leafLight),
    line(3.5, 9, 9.6, 3.5, 9, 3, "#d8c8a8", 0.15),
    line(4.6, 9, 9.6, 4.6, 9, 3, "#d8c8a8", 0.15),
    box(3.3, 8.6, 2.8, 1.5, 0.8, 0.3, C.wood),
    flower(12.5, 13, C.gold),
    flower(13.3, 12.2, C.white),
    ball(11, 12, 9.5, 0.4, "#e06a6a"),
  ),
  museum: J(
    oval(8, 8, 0.04, 7.5, 7, C.shadow),
    box(1.5, 1.5, 0, 13, 13, 0.6, C.stoneLight),
    box(1.5, 13, 0, 13, 1.5, 0.3, C.white),
    box(2.5, 2, 0.6, 11, 8.5, 6.5, C.white),
    gableY(2.5, 2, 11, 12, 7.1, 3.4, C.stoneLight, C.white, 0.6),
    // Columns along the front, and an urn by the steps.
    range(5).map((i) => cyl(3.3 + i * 2.35, 12.5, 0.6, 0.5, 6.5, C.white)),
    front(6.8, 10.52, 0.6, 2.4, 4, C.woodDark),
    frontRound(7, 14.02, 8.2, 2, 1.4, C.gold),
    cyl(13.6, 14.2, 0.6, 0.5, 0.6, C.stoneDark),
    ball(13.6, 14.2, 2, 0.9, "#c06a3a"),
    cyl(13.6, 14.2, 2.6, 0.45, 0.6, "#c06a3a"),
  ),
};

// --- Fields -------------------------------------------------------------------------------------

/** A field's picture; producing fields grow fuller as they go up a level. */
export function fieldArt(kind: FieldKind, level = 1): string {
  const lv = Math.max(1, Math.min(3, level));
  switch (kind) {
    case "grove": {
      const spots: [number, number, number][] = [
        [4, 4, 0.9],
        [11, 3.5, 1],
        [7.5, 7.5, 1.1],
        [3.5, 11, 0.85],
        [12, 10, 0.95],
        [8, 13, 0.8],
        [13.5, 6.5, 0.7],
      ];
      return J(
        ground(0.8, 0.8, 15.2, 15.2, C.grassDark),
        range(10).map((i) => ball(2 + ((i * 7) % 12), 2 + ((i * 5) % 12), 0.2, 0.4, C.leafDark)),
        spots.slice(0, 3 + lv).map(([x, y, s], i) => (i % 3 === 2 ? fir(x, y, s) : tree(x, y, s, i % 2 ? C.leafDark : C.leaf))),
        cyl(13, 13.5, 0, 0.9, 1.2, C.wood),
        oval(13, 13.5, 1.22, 0.6, 0.6, C.woodLight),
        line(12.4, 14.2, 0, 13.4, 13.2, 2.2, C.woodDark, 0.25),
      );
    }
    case "pasture": {
      const sheep = (x: number, y: number) =>
        J(
          oval(x, y, 0.05, 1.6, 1.1, C.shadow),
          line(x - 0.6, y + 0.3, 0, x - 0.6, y + 0.3, 1.2, "#2b2321", 0.25),
          line(x + 0.7, y + 0.3, 0, x + 0.7, y + 0.3, 1.2, "#2b2321", 0.25),
          ball(x, y, 1.9, 1.3, C.white),
          ball(x - 0.4, y - 0.5, 2.6, 0.8, "#ffffff"),
          ball(x + 1.3, y + 0.5, 2.2, 0.55, "#2b2321"),
        );
      return J(
        ground(0.8, 0.8, 15.2, 15.2, C.lawn),
        // A fence round the edge.
        line(1.2, 1.2, 1.3, 14.8, 1.2, 1.3, C.woodLight, 0.3),
        line(1.2, 1.2, 1.3, 1.2, 14.8, 1.3, C.woodLight, 0.3),
        range(5).map((i) => line(1.2 + i * 3.4, 1.2, 0, 1.2 + i * 3.4, 1.2, 1.8, C.woodDark, 0.35)),
        range(4).map((i) => line(1.2, 4.6 + i * 3.4, 0, 1.2, 4.6 + i * 3.4, 1.8, C.woodDark, 0.35)),
        box(10.5, 3, 0, 3, 2.2, 2.2, C.red),
        gableX(10.5, 3, 3, 2.2, 2.2, 1.2, C.woodDark, C.red, 0.3),
        (
          [
            [5, 5],
            [8.5, 9],
            [4.5, 11.5],
            [11.5, 12],
            [12.5, 8],
          ] as P2[]
        )
          .slice(0, lv + 1)
          .map(([x, y]) => sheep(x, y)),
        line(14.8, 1.2, 1.3, 14.8, 14.8, 1.3, C.woodLight, 0.3),
        line(1.2, 14.8, 1.3, 14.8, 14.8, 1.3, C.woodLight, 0.3),
        range(5).map((i) => line(14.8, 1.2 + i * 3.4, 0, 14.8, 1.2 + i * 3.4, 1.8, C.woodDark, 0.35)),
        range(5).map((i) => line(1.2 + i * 3.4, 14.8, 0, 1.2 + i * 3.4, 14.8, 1.8, C.woodDark, 0.35)),
      );
    }
    case "beehive": {
      const hive = (x: number, y: number) => J(oval(x + 1, y + 1, 0.05, 1.8, 1.6, C.shadow), box(x, y, 0, 2.2, 2, 0.6, C.woodDark), box(x + 0.15, y + 0.1, 0.6, 1.9, 1.8, 1.1, C.gold), box(x + 0.15, y + 0.1, 1.7, 1.9, 1.8, 1.1, C.white), box(x, y, 2.8, 2.2, 2, 0.4, C.wood), front(x + 0.7, y + 1.92, 0.8, 0.8, 0.3, "#2b2321"));
      return J(
        ground(0.8, 0.8, 15.2, 15.2, C.grass),
        range(12).map((i) => flower(1.8 + ((i * 5) % 12.5), 1.8 + ((i * 7) % 12.5), [C.pink, C.white, C.purple, C.gold][i % 4], 0.9)),
        (
          [
            [3, 3],
            [9, 3.5],
            [6, 8],
            [11, 10],
            [3, 11],
          ] as P2[]
        )
          .slice(0, lv + 2)
          .map(([x, y]) => hive(x, y)),
        range(5).map((i) => ball(4 + i * 2.2, 6 + ((i * 3) % 5), 3.5 + (i % 3), 0.28, "#2b2321")),
      );
    }
    case "cave": {
      return J(
        ground(0.8, 0.8, 15.2, 15.2, "#a8a090"),
        // A rocky hill with a dark mouth, crystals and a mine cart.
        ball(7, 6, 1, 6, C.stoneDark),
        ball(4.5, 4, 3.5, 3.6, C.stone),
        ball(10, 5, 2.8, 3.8, C.stone),
        ball(7, 8.5, 1.4, 4, C.stone),
        frontRound(5.5, 12.4, 0, 3.2, 4, "#2b2321"),
        box(5.4, 12.3, 0, 0.4, 0.3, 3.6, C.woodDark),
        box(8.4, 12.3, 0, 0.4, 0.3, 3.6, C.woodDark),
        box(5.4, 12.3, 3.4, 3.4, 0.3, 0.4, C.woodDark),
        line(7, 12.6, 0.05, 7, 15.2, 0.05, "#6a6a72", 0.25),
        line(7.8, 12.6, 0.05, 7.8, 15.2, 0.05, "#6a6a72", 0.25),
        (
          [
            [12.5, 9],
            [2.5, 10],
            [13, 13],
            [11.2, 2.4],
            [2.4, 13.6],
          ] as P2[]
        )
          .slice(0, lv + 2)
          .map(([x, y], i) => J(cone(x, y, 0, 0.9, 3, i % 2 ? C.cyan : C.purple), cone(x + 0.8, y + 0.5, 0, 0.6, 2, i % 2 ? C.purple : C.pink), glow(x, y, 2, 1.6))),
        box(9.5, 13, 0.4, 2.4, 1.6, 1.4, "#55555e"),
        cone(10.2, 13.8, 1.8, 0.5, 1.2, C.purple),
        cone(11.1, 13.7, 1.8, 0.4, 1, C.cyan),
      );
    }
    case "meadow":
      return J(
        ground(0.8, 0.8, 15.2, 15.2, "#9ad07a"),
        range(34).map((i) => flower(1.6 + ((i * 7.3) % 12.8), 1.6 + ((i * 4.7 + Math.floor(i / 3) * 1.3) % 12.8), [C.pink, C.white, C.purple, C.gold, "#e06a6a"][i % 5], 0.8 + (i % 3) * 0.3)),
        // A butterfly.
        ball(9, 6, 4, 0.35, "#f2a43a"),
        ball(9.5, 6, 4, 0.35, "#f2a43a"),
      );
    case "pond":
      return J(
        ground(0.8, 0.8, 15.2, 15.2, C.grass),
        oval(8, 8, 0.03, 6.5, 5.8, "#b8a878"),
        oval(8, 8, 0.04, 5.8, 5.1, C.water),
        oval(7.4, 7.4, 0.05, 3.6, 3, C.waterLight),
        // Lily pads, reeds, and a duck.
        oval(5, 9.5, 0.06, 1, 0.8, C.leafLight),
        ball(5.2, 9.4, 0.3, 0.3, C.pink),
        oval(10.5, 6, 0.06, 0.9, 0.7, C.leafLight),
        range(5).map((i) => line(2.6 + i * 0.4, 4 + (i % 2) * 0.5, 0, 2.4 + i * 0.5, 3.6 + (i % 2) * 0.5, 3 + (i % 3), C.leafDark, 0.22)),
        range(3).map((i) => ball(2.4 + i * 0.5, 3.6 + (i % 2) * 0.5, 3 + (i % 3), 0.3, C.woodDark)),
        oval(10, 10.5, 0.07, 1.1, 0.7, "#00000022"),
        ball(10, 10.5, 0.7, 0.9, C.white),
        ball(10.8, 10.8, 1.6, 0.55, C.leaf),
        ball(11.3, 11, 1.5, 0.25, C.gold),
        rock(13.4, 12.6, 0.8),
      );
  }
}

/** A field plot nobody has made anything of yet: wild grass and a little sign. */
export const EMPTY_FIELD = J(
  ground(0.8, 0.8, 15.2, 15.2, "#9ccf72"),
  range(14).map((i) => {
    const x = 2 + ((i * 7) % 12);
    const y = 2 + ((i * 5 + Math.floor(i / 2)) % 12);
    return J(line(x, y, 0, x - 0.3, y, 1.2, C.grassDark, 0.25), line(x, y, 0, x + 0.4, y + 0.2, 1, C.leafDark, 0.25));
  }),
  line(8, 8, 0, 8, 8, 3, C.woodDark, 0.3),
  front(6.8, 8.02, 2.2, 2.4, 1.4, C.woodLight),
);

/** A building plot with nothing on it yet: bare earth, stakes and string. */
export const EMPTY_PLOT = J(
  ground(2, 2, 14, 14, C.dirt),
  range(6).map((i) => ball(3.5 + ((i * 5) % 9), 3.5 + ((i * 7) % 9), 0.15, 0.35, C.dirtDark)),
  [
    [3, 3],
    [13, 3],
    [3, 13],
    [13, 13],
  ].map(([x, y]) => line(x, y, 0, x, y, 2, C.woodLight, 0.35)),
  line(3, 3, 1.6, 13, 3, 1.6, C.white, 0.12),
  line(3, 3, 1.6, 3, 13, 1.6, C.white, 0.12),
  line(13, 3, 1.6, 13, 13, 1.6, C.white, 0.12),
  line(3, 13, 1.6, 13, 13, 1.6, C.white, 0.12),
);

/** Wild land the village hasn't grown into yet: trees and rocks (a few kinds, picked by place). */
export const WILD = [
  J(ground(0.5, 0.5, 15.5, 15.5, "#6f9a4f"), fir(4, 4, 1.1), fir(10.5, 5, 0.9), tree(6, 11, 0.9, C.leafDark), rock(12.5, 12, 1.2)),
  J(ground(0.5, 0.5, 15.5, 15.5, "#6f9a4f"), tree(5, 5, 1, C.leafDark), fir(11, 9, 1.2), bush(4, 12, 1.4, C.leafDark)),
  J(ground(0.5, 0.5, 15.5, 15.5, "#6f9a4f"), rock(4, 4, 1.5), fir(9.5, 4.5, 1), fir(5, 10.5, 1.05), fir(12, 12, 0.85)),
];

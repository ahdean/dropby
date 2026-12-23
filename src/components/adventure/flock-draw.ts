import {
  DV,
  FARMS,
  GROUND,
  HUNTERS,
  QUEST_ITEMS,
  RELEASE,
  SHEEP_STEP,
  SPRINT_PACE,
  farmBeside,
  farmSpot,
  isUpgrade,
  questLive,
  whyNotBuild,
  whyNotUpgrade,
  type BuildId,
  type Dir,
  type Farm,
  type Flock,
  type HunterKind,
  type QuestItemId,
  type Sheep,
  type Terrain,
  type Wolf,
} from "@/lib/adventure/flock";

/**
 * Drawing Flock & Fangs on a canvas: the ground (once a round), then each
 * frame the farms, the sheep and the hunters. Pixel art, a tile 16 pixels.
 */

/** Pixels a tile on the canvas (the page scales it). */
export const T = 16;

export const ACT_LETTER: Record<Dir, string> = { up: "I", left: "J", down: "K", right: "L" };

type Three = [string, string, string];

/** Each terrain's colours: its grass (two shades and a fleck), flowers, deep ground (snow, ash), water, sand, and open sky or a chasm (void). */
type Look = { a: string; b: string; fleck: string; bloom: [string, string] | null; slow: Three; water: Three; sand: Three; void?: Three };
const LOOK: Record<Terrain, Look> = {
  meadow: { a: "#7fb35a", b: "#78ac53", fleck: "#679a45", bloom: ["#f4f1ea", "#f2d04a"], slow: ["#8a7a5a", "#837354", "#6f6146"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"], sand: ["#e3cf93", "#dcc78b", "#c7ae6f"] },
  forest: { a: "#5f9447", b: "#5a8d43", fleck: "#4a7a36", bloom: ["#c9a46a", "#9a6b3f"], slow: ["#6b5a40", "#65553c", "#54462f"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"], sand: ["#d6c08a", "#cfb982", "#b89f66"] },
  river: { a: "#7db85c", b: "#76b056", fleck: "#5f9a45", bloom: ["#f4f1ea", "#9ad0f0"], slow: ["#8a7a5a", "#837354", "#6f6146"], water: ["#3f7fc4", "#3a76b8", "#7fb4e6"], sand: ["#e3cf93", "#dcc78b", "#c7ae6f"] },
  snow: { a: "#e3eaf0", b: "#dde5ec", fleck: "#c3d1de", bloom: null, slow: ["#fdfeff", "#f8fbfe", "#a9bfd3"], water: ["#a9cfe8", "#a1c8e3", "#e8f4fc"], sand: ["#d9dde0", "#d2d7db", "#b9c0c6"] },
  volcano: { a: "#4c403b", b: "#473c37", fleck: "#3a302c", bloom: ["#6b5a52", "#e2531d"], slow: ["#8a817c", "#837a75", "#a8a09a"], water: ["#d8461b", "#cc3f18", "#f59a23"], sand: ["#5d524c", "#574c46", "#463c37"] },
  coast: { a: "#86b85c", b: "#80b156", fleck: "#6c9d47", bloom: ["#f4f1ea", "#e86a8a"], slow: ["#8a7a5a", "#837354", "#6f6146"], water: ["#2f6fb3", "#2b68a8", "#8cc0ee"], sand: ["#ead79c", "#e4d094", "#cfb877"] },
  plains: { a: "#a1bf5c", b: "#9ab856", fleck: "#84a245", bloom: ["#f2d04a", "#e9e4d0"], slow: ["#86a83f", "#81a23b", "#5f7f26"], water: ["#3f7fc4", "#3a76b8", "#7fb4e6"], sand: ["#e3cf93", "#dcc78b", "#c7ae6f"] },
  islands: { a: "#72bb5c", b: "#6cb456", fleck: "#58a046", bloom: ["#ff8fb1", "#f2d04a"], slow: ["#8a7a5a", "#837354", "#6f6146"], water: ["#2a9bb5", "#2793ab", "#9fe8ef"], sand: ["#f0dfa8", "#eadaa0", "#d6c27f"] },
  clouds: { a: "#f4f8ff", b: "#ecf2fb", fleck: "#d3e0f1", bloom: ["#ffe9a8", "#ffffff"], slow: ["#ffffff", "#fbfdff", "#cfdcee"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"], sand: ["#f9f3df", "#f4eed8", "#e2d8b8"], void: ["#86bdf0", "#80b7ea", "#ffffff"] },
  summit: { a: "#eef3f7", b: "#e7eef4", fleck: "#cbd8e3", bloom: null, slow: ["#ffffff", "#fafcfe", "#b8cada"], water: ["#a9cfe8", "#a1c8e3", "#e8f4fc"], sand: ["#d9dde0", "#d2d7db", "#b9c0c6"], void: ["#a3cdf2", "#9cc6ec", "#ffffff"] },
  rainbow: { a: "#f4f8ff", b: "#ecf2fb", fleck: "#d3e0f1", bloom: null, slow: ["#ffffff", "#fbfdff", "#cfdcee"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"], sand: ["#fbfcff", "#f1f5fc", "#d9e3f2"], void: ["#6fa9e8", "#69a3e2", "#ffffff"] },
  goldmtn: { a: "#c9a35a", b: "#c29c53", fleck: "#a8843f", bloom: ["#ffe28a", "#8a6a2a"], slow: ["#b08a4a", "#a98444", "#8c6c33"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"], sand: ["#e3cf93", "#dcc78b", "#c7ae6f"], void: ["#3a2a1a", "#34261a", "#6a5238"] },
  crystal: { a: "#3a3646", b: "#363242", fleck: "#2b2836", bloom: ["#7ff0e0", "#c48cff"], slow: ["#4a3f38", "#453a33", "#2f2722"], water: ["#1f4f7a", "#1c4970", "#6fd8ff"], sand: ["#5a5468", "#55506a", "#45405a"], void: ["#14121c", "#100e17", "#7ff0e0"] },
  moon: { a: "#a9a9ae", b: "#a3a3a8", fleck: "#8c8c92", bloom: ["#d8d8de", "#6f6f76"], slow: ["#c4c4c9", "#bebec3", "#9a9aa0"], water: ["#3f7fc4", "#3a76b8", "#6aa0dc"], sand: ["#b9b9be", "#b3b3b8", "#9a9aa0"], void: ["#121220", "#0f0f1b", "#ffffff"] },
  lair: { a: "#3b3134", b: "#372e31", fleck: "#2a2225", bloom: ["#e8dcc0", "#e2531d"], slow: ["#6d6466", "#676063", "#8a8285"], water: ["#d8461b", "#cc3f18", "#f59a23"], sand: ["#5d524c", "#574c46", "#463c37"], void: ["#120c0c", "#0e0909", "#e2531d"] },
};

/** Rainbow Road's stripes, red to violet. */
const RAINBOW = ["#e8453c", "#f08a2c", "#f2cf3c", "#5cbf4a", "#3f8fe0", "#5a55c8", "#9a4fc4"];
/** Light skies (wisps of cloud below) or dark chasms (specks: stars, gleams). */
const SKY: Partial<Record<Terrain, true>> = { clouds: true, summit: true, rainbow: true };

/** The ground, the pens and what's in the way: drawn once a round. */
export function drawGround(f: Pick<Flock, "w" | "h" | "ground" | "terrain"> & { wolves: Pick<Wolf, "pen" | "kind">[] }): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = f.w * T;
  c.height = f.h * T;
  const ctx = c.getContext("2d")!;
  const look = LOOK[f.terrain];
  const wetAt = (x: number, y: number) => x >= 0 && y >= 0 && x < f.w && y < f.h && (f.ground[y * f.w + x] === GROUND.water || f.ground[y * f.w + x] === GROUND.bridge);
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const g = f.ground[y * f.w + x];
      const px = x * T;
      const py = y * T;
      const fleck = (colour: string, n: number) => {
        ctx.fillStyle = colour;
        if (hash % n === 0) ctx.fillRect(px + (hash % 11), py + ((hash >> 4) % 11) + 2, 2, 3);
        if (hash % (n + 2) === 0) ctx.fillRect(px + ((hash >> 3) % 12) + 1, py + ((hash >> 7) % 12), 1, 3);
      };
      if (g === GROUND.void) {
        // Open sky far below, or a dark chasm: a drop shadow under the edge above.
        const v = look.void ?? ["#14121c", "#100e17", "#ffffff"];
        ctx.fillStyle = (x + y) % 2 ? v[0] : v[1];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = v[2];
        if (SKY[f.terrain]) {
          if (hash % 4 === 0) ctx.fillRect(px + ((hash >> 2) % 7), py + ((hash >> 5) % 12) + 2, 6 + (hash % 4), 2);
          if (hash % 9 === 0) ctx.fillRect(px + ((hash >> 3) % 8) + 2, py + ((hash >> 7) % 10) + 1, 4, 1);
        } else if (hash % 5 === 0) ctx.fillRect(px + ((hash >> 2) % 14), py + ((hash >> 5) % 14), 1, 1);
        if (y > 0 && f.ground[(y - 1) * f.w + x] !== GROUND.void) {
          ctx.fillStyle = "rgba(0,0,0,0.28)";
          ctx.fillRect(px, py, T, 4);
        }
      } else if (g === GROUND.water) {
        // Water (or a frozen pond); foam where it meets the land.
        ctx.fillStyle = (x + y) % 2 ? look.water[0] : look.water[1];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = look.water[2];
        ctx.fillRect(px + ((hash >> 2) % 8) + 2, py + ((hash >> 5) % 10) + 3, 5, 1);
        if (hash % 3 === 0) ctx.fillRect(px + ((hash >> 6) % 8) + 1, py + ((hash >> 9) % 8) + 2, 3, 1);
        if (f.terrain !== "volcano" && f.terrain !== "snow") {
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          if (!wetAt(x, y - 1)) ctx.fillRect(px, py, T, 2);
          if (!wetAt(x, y + 1)) ctx.fillRect(px, py + T - 2, T, 2);
          if (!wetAt(x - 1, y)) ctx.fillRect(px, py, 2, T);
          if (!wetAt(x + 1, y)) ctx.fillRect(px + T - 2, py, 2, T);
        }
      } else if (g === GROUND.lava) {
        ctx.fillStyle = (x + y) % 2 ? "#d8461b" : "#cf4019";
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = "#f59a23";
        ctx.fillRect(px + ((hash >> 2) % 9) + 1, py + ((hash >> 5) % 9) + 2, 5, 3);
        ctx.fillStyle = "#ffd166";
        ctx.fillRect(px + ((hash >> 4) % 11) + 2, py + ((hash >> 8) % 11) + 2, 2, 2);
      } else if (g === GROUND.bridge) {
        // Planks across the water.
        ctx.fillStyle = look.water[0];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = "#6e4a2a";
        const across = wetAt(x, y - 1) && wetAt(x, y + 1) && !(wetAt(x - 1, y) && wetAt(x + 1, y));
        if (across) ctx.fillRect(px, py + 1, T, T - 2);
        else ctx.fillRect(px + 1, py, T - 2, T);
        ctx.fillStyle = "#a8774a";
        for (let i = 0; i < 4; i++) {
          if (across) ctx.fillRect(px + i * 4 + 1, py + 2, 3, T - 4);
          else ctx.fillRect(px + 2, py + i * 4 + 1, T - 4, 3);
        }
      } else if (g === GROUND.dirt) {
        ctx.fillStyle = (x + y) % 2 ? "#6b5a44" : "#665540";
        ctx.fillRect(px, py, T, T);
        fleck("#57482f", 3);
      } else if (g === GROUND.slow) {
        // Deep snow, ash, or long grass.
        ctx.fillStyle = (x + y) % 2 ? look.slow[0] : look.slow[1];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = look.slow[2];
        ctx.fillRect(px + 2, py + 10 + (hash % 3), 9, 1);
        ctx.fillRect(px + 6, py + 4 + (hash % 3), 7, 1);
      } else if (g === GROUND.sand) {
        ctx.fillStyle = (x + y) % 2 ? look.sand[0] : look.sand[1];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = look.sand[2];
        if (hash % 2 === 0) ctx.fillRect(px + ((hash >> 2) % 12) + 1, py + ((hash >> 5) % 12) + 2, 1, 1);
        if (hash % 3 === 0) ctx.fillRect(px + ((hash >> 4) % 12) + 2, py + ((hash >> 7) % 12) + 1, 2, 1);
        if (hash % 47 === 0) {
          // A shell.
          ctx.fillStyle = "#f7efe2";
          ctx.fillRect(px + 6, py + 7, 3, 2);
          ctx.fillStyle = "#e7a08a";
          ctx.fillRect(px + 7, py + 7, 1, 1);
        }
      } else if (f.terrain === "rainbow" && g !== GROUND.obstacle) {
        // Diagonal stripes of rainbow, a sparkle here and there.
        const band = (((Math.floor((x - y) / 2) % 7) + 7) % 7) as number;
        ctx.fillStyle = RAINBOW[band];
        ctx.fillRect(px, py, T, T);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        if ((x + y) % 2) ctx.fillRect(px, py, T, 2);
        if (hash % 13 === 0) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(px + ((hash >> 2) % 12) + 2, py + ((hash >> 5) % 12) + 2, 2, 2);
        }
      } else {
        ctx.fillStyle = (x + y) % 2 ? look.a : look.b;
        ctx.fillRect(px, py, T, T);
        fleck(look.fleck, 5);
        if (look.bloom && hash % 31 === 0) {
          ctx.fillStyle = hash % 2 ? look.bloom[0] : look.bloom[1];
          ctx.fillRect(px + ((hash >> 2) % 12) + 2, py + ((hash >> 5) % 12) + 2, 2, 2);
        }
      }
      if (g === GROUND.obstacle) drawObstacle(ctx, f.terrain, px, py, hash);
    }
  // The hunters' dens: fenced pens, where caught sheep are kept.
  for (const w of f.wolves) {
    const x0 = w.pen.x * T;
    const y0 = w.pen.y * T;
    const size = 4 * T;
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(x0, y0 + 2, size, 2);
    ctx.fillRect(x0, y0 + size - 4, size, 2);
    ctx.fillRect(x0 + 2, y0, 2, size);
    ctx.fillRect(x0 + size - 4, y0, 2, size);
    ctx.fillStyle = "#5a3a1b";
    for (let i = 0; i <= 4; i++) {
      for (const [px, py] of [
        [x0 + i * T - (i === 4 ? 6 : 0), y0],
        [x0 + i * T - (i === 4 ? 6 : 0), y0 + size - 6],
        [x0, y0 + i * T - (i === 4 ? 6 : 0)],
        [x0 + size - 6, y0 + i * T - (i === 4 ? 6 : 0)],
      ])
        ctx.fillRect(px + 1, py, 4, 6);
    }
    // Bones in the den (and a fin or a paw on a shark's or a bear's).
    const bx = (w.pen.x + 1) * T;
    const by = (w.pen.y + 1) * T;
    ctx.fillStyle = "#e8e0cc";
    ctx.fillRect(bx + 3, by + 25, 8, 2);
    ctx.fillRect(bx + 2, by + 24, 2, 4);
    ctx.fillRect(bx + 10, by + 24, 2, 4);
    if (w.kind === "shark") {
      ctx.fillStyle = "#3e5260";
      for (let i = 0; i < 6; i++) ctx.fillRect(bx + 18 + i, by + 10 - i, 1, i + 1);
      ctx.fillRect(bx + 16, by + 11, 10, 1);
    } else if (w.kind === "bear") {
      ctx.fillStyle = "#4a2e17";
      ctx.fillRect(bx + 18, by + 6, 6, 5);
      for (const ox of [17, 20, 23]) ctx.fillRect(bx + ox, by + 3, 2, 2);
    }
  }
  return c;
}

/** A rock, a pine, an oak, a palm, an ice boulder or black rock, by terrain. */
function drawObstacle(ctx: CanvasRenderingContext2D, terrain: Terrain, px: number, py: number, hash: number) {
  if (terrain === "clouds" || terrain === "rainbow") {
    // A storm cloud: grey puffs, darker underneath, now and then a spark.
    ctx.fillStyle = "#5d6675";
    ctx.fillRect(px + 1, py + 6, 14, 8);
    ctx.fillRect(px + 3, py + 3, 6, 4);
    ctx.fillRect(px + 8, py + 2, 6, 5);
    ctx.fillStyle = "#8a93a3";
    ctx.fillRect(px + 2, py + 6, 12, 5);
    ctx.fillRect(px + 4, py + 4, 4, 3);
    ctx.fillRect(px + 9, py + 3, 4, 3);
    ctx.fillStyle = "#b3bcc9";
    ctx.fillRect(px + 5, py + 4, 2, 1);
    ctx.fillRect(px + 10, py + 3, 2, 1);
    if (hash % 3 === 0) {
      ctx.fillStyle = "#ffe14a";
      ctx.fillRect(px + 7, py + 12, 2, 2);
      ctx.fillRect(px + 6, py + 14, 2, 2);
    }
    return;
  }
  if (terrain === "crystal" && hash % 3 === 0) {
    // A cluster of glowing crystals.
    const [lite, mid, dark] = hash % 2 ? ["#c8fff6", "#5fe3d2", "#2a8f88"] : ["#f0d6ff", "#b07ef0", "#6a3fa8"];
    ctx.fillStyle = "#26222e";
    ctx.fillRect(px + 1, py + 10, 14, 5);
    for (const [cx, w, h] of [[3, 3, 9], [7, 4, 13], [12, 3, 8]]) {
      ctx.fillStyle = dark;
      ctx.fillRect(px + cx, py + 15 - h, w, h);
      ctx.fillStyle = mid;
      ctx.fillRect(px + cx, py + 15 - h + 1, w - 1, h - 2);
      ctx.fillStyle = lite;
      ctx.fillRect(px + cx, py + 15 - h + 1, 1, h - 3);
    }
    return;
  }
  if (terrain === "goldmtn") {
    // A golden crag: brown rock with a vein of gold.
    ctx.fillStyle = "#4a3418";
    ctx.fillRect(px + 1, py + 2, T - 2, T - 3);
    ctx.fillStyle = "#8a6430";
    ctx.fillRect(px + 2, py + 3, T - 4, T - 5);
    ctx.fillStyle = "#a9803f";
    ctx.fillRect(px + 3, py + 4, 6, 3);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(px + 4 + (hash % 3), py + 9, 5, 1);
    ctx.fillRect(px + 8 + (hash % 3), py + 10, 3, 1);
    ctx.fillStyle = "#fff3b0";
    ctx.fillRect(px + 5 + (hash % 3), py + 9, 1, 1);
    return;
  }
  if (terrain === "summit") {
    // A rock with a cap of snow.
    ctx.fillStyle = "#3d4650";
    ctx.fillRect(px + 1, py + 3, T - 2, T - 4);
    ctx.fillStyle = "#6f7c88";
    ctx.fillRect(px + 2, py + 5, T - 4, T - 7);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(px + 2, py + 3, T - 4, 3);
    ctx.fillRect(px + 4, py + 6, 5, 1);
    return;
  }
  if (terrain === "moon") {
    // A moon boulder, pocked with little craters.
    ctx.fillStyle = "#4e4e56";
    ctx.fillRect(px + 2, py + 3, T - 4, T - 5);
    ctx.fillStyle = "#86868e";
    ctx.fillRect(px + 3, py + 4, T - 6, T - 7);
    ctx.fillStyle = "#5e5e66";
    ctx.fillRect(px + 5, py + 6, 2, 2);
    ctx.fillRect(px + 9 + (hash % 2), py + 9, 2, 2);
    ctx.fillStyle = "#b3b3ba";
    ctx.fillRect(px + 4, py + 5, 3, 1);
    return;
  }
  if (terrain === "forest") {
    // A pine from above: a round crown of needles, darker at the rim, a lighter tip in the middle.
    const rows = [4, 8, 10, 12, 12, 14, 14, 14, 14, 12, 12, 10, 8, 4];
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    rows.forEach((w, i) => ctx.fillRect(px + (16 - w) / 2 + 2, py + i + 3, w, 1));
    ctx.fillStyle = "#183d1d";
    rows.forEach((w, i) => ctx.fillRect(px + (16 - w) / 2, py + i + 1, w, 1));
    ctx.fillStyle = "#2a6230";
    rows.slice(2, -2).forEach((w, i) => ctx.fillRect(px + (16 - w) / 2 + 2, py + i + 3, w - 4, 1));
    ctx.fillStyle = "#3f8a44";
    for (const [a, b] of [[7, 3], [4, 6], [10, 6], [3, 10], [11, 10], [7, 12]]) ctx.fillRect(px + a, py + b, 2, 2);
    ctx.fillStyle = "#6bb86a";
    ctx.fillRect(px + 7, py + 7, 2, 2);
    if (hash % 3 === 0) {
      ctx.fillStyle = "#5aa65a";
      ctx.fillRect(px + 5, py + 4, 1, 1);
    }
    return;
  }
  if ((terrain === "plains" && hash % 4 !== 0) || (terrain === "coast" && hash % 3 === 0)) {
    // An oak (or a bush by the sea) from above: a lumpy round crown.
    const rows = [6, 10, 12, 14, 14, 14, 14, 14, 12, 10, 6];
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    rows.forEach((w, i) => ctx.fillRect(px + (16 - w) / 2 + 2, py + i + 5, w, 1));
    ctx.fillStyle = "#2d5a1e";
    rows.forEach((w, i) => ctx.fillRect(px + (16 - w) / 2, py + i + 2, w, 1));
    ctx.fillStyle = "#4b8a2e";
    rows.slice(1, -1).forEach((w, i) => ctx.fillRect(px + (16 - w) / 2 + 2, py + i + 3, w - 4, 1));
    ctx.fillStyle = "#73b04a";
    for (const [a, b] of [[5, 4], [9, 5], [4, 8], [10, 9], [7, 7]]) ctx.fillRect(px + a, py + b, 2, 2);
    if (hash % 5 === 0) {
      ctx.fillStyle = "#d9452b";
      ctx.fillRect(px + 8, py + 10, 1, 1);
      ctx.fillRect(px + 5, py + 6, 1, 1);
    }
    return;
  }
  if (terrain === "islands" && hash % 4 !== 0) {
    // A palm from above: fronds in a star round a brown middle.
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(px + 4, py + 6, 10, 9);
    ctx.fillStyle = "#2f7a35";
    for (let i = 1; i < 8; i++) {
      ctx.fillRect(px + 7 - i, py + 7 - Math.floor(i / 2), 2, 2);
      ctx.fillRect(px + 7 + i, py + 7 - Math.floor(i / 2), 2, 2);
      ctx.fillRect(px + 7 - Math.floor(i / 2), py + 7 + i, 2, 2);
      ctx.fillRect(px + 7 + Math.floor(i / 2), py + 7 - i, 2, 2);
    }
    ctx.fillStyle = "#56a84a";
    for (let i = 1; i < 6; i++) {
      ctx.fillRect(px + 7 - i, py + 7 - Math.floor(i / 2), 1, 1);
      ctx.fillRect(px + 8 + i, py + 7 - Math.floor(i / 2), 1, 1);
    }
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(px + 6, py + 6, 4, 4);
    ctx.fillStyle = "#4a3018";
    ctx.fillRect(px + 7, py + 7, 2, 2);
    return;
  }
  const [dark, mid, light, low] =
    terrain === "snow"
      ? ["#5b7488", "#a9c3d6", "#e3f0f9", "#7f9bb0"]
      : terrain === "volcano" || terrain === "lair"
        ? ["#121012", "#2e2a2c", "#4a4547", "#1f1c1e"]
        : terrain === "crystal"
          ? ["#1a1722", "#3a3448", "#544c66", "#2a2534"]
          : ["#3d4045", "#8a8f96", "#b5bac0", "#62676d"];
  ctx.fillStyle = dark;
  ctx.fillRect(px + 1, py + 2, T - 2, T - 3);
  ctx.fillStyle = mid;
  ctx.fillRect(px + 2, py + 3, T - 4, T - 5);
  ctx.fillStyle = light;
  ctx.fillRect(px + 3, py + 4, 6, 3);
  ctx.fillStyle = low;
  ctx.fillRect(px + 2, py + T - 5, T - 4, 2);
  ctx.fillRect(px + T - 5, py + 6, 2, T - 9);
  if ((terrain === "volcano" || terrain === "lair") && hash % 2 === 0) {
    ctx.fillStyle = "#e2531d";
    ctx.fillRect(px + 5, py + 8, 4, 1);
    ctx.fillRect(px + 8, py + 9, 1, 2);
  }
}

function drawFarm(ctx: CanvasRenderingContext2D, farm: Farm, mine: boolean, t: number) {
  const x = farm.x * T;
  const y = farm.y * T;
  const s = farm.size * T;
  switch (farm.kind) {
    case "medium": // A hay field: golden, in rows.
      ctx.fillStyle = "#8a6a1e";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#e2c15a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#b8952e";
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 2, y + 3 + i * 3, s - 4, 1);
      break;
    case "small": // Clover, with a coin (it pays).
      ctx.fillStyle = "#24521f";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#3f8f3a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#8fd17a";
      for (const [a, b] of [[3, 3], [9, 4], [5, 9], [11, 11], [2, 12]]) ctx.fillRect(x + a, y + b, 2, 2);
      ctx.fillStyle = "#f2d04a";
      ctx.fillRect(x + 10, y + 2, 4, 4);
      ctx.fillStyle = "#c79a1e";
      ctx.fillRect(x + 11, y + 3, 2, 2);
      break;
    case "hard": // A thick hedge.
      ctx.fillStyle = "#1d401b";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#2f6b2c";
      ctx.fillRect(x + 2, y + 2, s - 4, s - 4);
      ctx.fillStyle = "#4a9a44";
      for (const [a, b] of [[3, 3], [8, 4], [4, 9], [10, 9]]) ctx.fillRect(x + a, y + b, 3, 3);
      break;
    case "thorn": // Brambles.
      ctx.fillStyle = "#3b2418";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#6b4a3a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#e6d6b0";
      for (const [a, b] of [[2, 2], [7, 3], [12, 2], [4, 7], [10, 8], [2, 12], [8, 12], [13, 13]]) {
        ctx.fillRect(x + a, y + b, 1, 2);
        ctx.fillRect(x + a - 1, y + b + 1, 3, 1);
      }
      ctx.fillStyle = "#8a3b8a";
      for (const [a, b] of [[5, 4], [11, 5], [6, 11]]) ctx.fillRect(x + a, y + b, 2, 2);
      break;
    case "stone": // A stone fold.
      ctx.fillStyle = "#4b5056";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#9aa0a6";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#6d7379";
      ctx.fillRect(x + 1, y + 5, s - 2, 1);
      ctx.fillRect(x + 1, y + 10, s - 2, 1);
      ctx.fillRect(x + 7, y + 1, 1, 4);
      ctx.fillRect(x + 4, y + 6, 1, 4);
      ctx.fillRect(x + 11, y + 6, 1, 4);
      ctx.fillRect(x + 8, y + 11, 1, 4);
      ctx.fillStyle = "#c4c9ce";
      ctx.fillRect(x + 2, y + 2, 4, 1);
      break;
    case "large": // A red barn, seen from above: its roof, ridge and a white trim.
      ctx.fillStyle = "#5a1e18";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#c0503f";
      ctx.fillRect(x + 1, y + 1, s - 2, s / 2 - 1);
      ctx.fillStyle = "#93372b";
      ctx.fillRect(x + 1, y + s / 2, s - 2, s / 2 - 1);
      ctx.fillStyle = "#e8e0cc";
      ctx.fillRect(x + 1, y + s / 2 - 1, s - 2, 2);
      ctx.fillStyle = "#a8402f";
      for (let i = 4; i < s - 2; i += 5) {
        ctx.fillRect(x + i, y + 2, 1, s / 2 - 4);
        ctx.fillRect(x + i, y + s / 2 + 2, 1, s / 2 - 4);
      }
      break;
    case "workshop": // A plank roof, with an anvil and a hammer on it.
      ctx.fillStyle = "#3e2412";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#8a5a30";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#6e4523";
      for (let i = 3; i < s - 1; i += 3) ctx.fillRect(x + 1, y + i, s - 2, 1);
      ctx.fillStyle = "#2b2e33";
      ctx.fillRect(x + 3, y + 7, 9, 2);
      ctx.fillRect(x + 5, y + 9, 5, 2);
      ctx.fillRect(x + 4, y + 11, 7, 2);
      ctx.fillStyle = "#8a8f96";
      ctx.fillRect(x + 3, y + 7, 9, 1);
      ctx.fillStyle = "#c8a46a";
      ctx.fillRect(x + 10, y + 2, 1, 5);
      ctx.fillStyle = "#5b6067";
      ctx.fillRect(x + 8, y + 2, 5, 2);
      break;
    case "fortress": // Stone blocks with battlements round the rim and a dark keep in the middle.
      ctx.fillStyle = "#2c3035";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#a3a9b0";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#c9ced3";
      for (let i = 1; i < s - 1; i += 4) {
        ctx.fillRect(x + i, y + 1, 2, 2);
        ctx.fillRect(x + i, y + s - 3, 2, 2);
        ctx.fillRect(x + 1, y + i, 2, 2);
        ctx.fillRect(x + s - 3, y + i, 2, 2);
      }
      ctx.fillStyle = "#6d7379";
      ctx.fillRect(x + 4, y + 4, s - 8, s - 8);
      ctx.fillStyle = "#3d4045";
      ctx.fillRect(x + 6, y + 6, s - 12, s - 12);
      break;
    case "electric": // Brambles strung with live wire: it crackles.
      ctx.fillStyle = "#2a1a12";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#5a3e30";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#ffe14a";
      for (let i = 0; i < s - 2; i++) {
        const zig = [0, 1, 2, 1][i % 4];
        ctx.fillRect(x + 1 + i, y + 3 + zig, 1, 1);
        ctx.fillRect(x + 1 + i, y + s - 5 - zig, 1, 1);
      }
      ctx.fillStyle = "#9a9a9a";
      ctx.fillRect(x + 2, y + 1, 2, s - 2);
      ctx.fillRect(x + s - 4, y + 1, 2, s - 2);
      if (Math.floor(t * 6 + farm.id) % 3 === 0) {
        ctx.fillStyle = "#ffffff";
        const k = Math.floor(t * 6 + farm.id * 7) % (s - 4);
        ctx.fillRect(x + 2 + k, y + 2, 2, 2);
        ctx.fillRect(x + s - 4 - k, y + s - 5, 2, 2);
      }
      break;
    case "goldmine": // A dark mine mouth in the rock, gold heaped by it.
      ctx.fillStyle = "#2e2620";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#6b5a4a";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#120d0a";
      ctx.fillRect(x + 4, y + 3, 8, 7);
      ctx.fillRect(x + 5, y + 2, 6, 1);
      ctx.fillStyle = "#8a5a30";
      ctx.fillRect(x + 3, y + 3, 1, 8);
      ctx.fillRect(x + 12, y + 3, 1, 8);
      ctx.fillRect(x + 3, y + 2, 10, 1);
      ctx.fillStyle = "#ffd23f";
      for (const [a, b] of [[3, 12], [6, 12], [9, 12], [12, 12], [5, 11], [10, 11]]) ctx.fillRect(x + a, y + b, 2, 2);
      if (Math.floor(t * 3 + farm.id) % 4 === 0) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 7, y + 12, 1, 1);
        ctx.fillRect(x + 11, y + 11, 1, 1);
      }
      break;
    case "stronghold": // A stone keep two by two: walls, a tower at each corner, a slate roof.
      ctx.fillStyle = "#2c3035";
      ctx.fillRect(x, y, s, s);
      ctx.fillStyle = "#a3a9b0";
      ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.fillStyle = "#4a5a6e";
      ctx.fillRect(x + 6, y + 6, s - 12, s - 12);
      ctx.fillStyle = "#5f7088";
      for (let i = 8; i < s - 8; i += 3) ctx.fillRect(x + 6, y + i, s - 12, 1);
      for (const [a, b] of [[1, 1], [s - 8, 1], [1, s - 8], [s - 8, s - 8]]) {
        ctx.fillStyle = "#6d7379";
        ctx.fillRect(x + a, y + b, 7, 7);
        ctx.fillStyle = "#c9ced3";
        ctx.fillRect(x + a + 1, y + b + 1, 2, 2);
        ctx.fillRect(x + a + 4, y + b + 1, 2, 2);
      }
      break;
  }
  // Bitten: cracks, and what's left of it (in pips, or a bar when there's a lot).
  if (farm.hp < farm.maxHp) {
    ctx.fillStyle = "rgba(20,10,0,0.7)";
    ctx.fillRect(x + s / 2 - 1, y + 2, 1, s / 2);
    ctx.fillRect(x + s / 2, y + s / 2, 3, 1);
    ctx.fillRect(x + s / 2 + 2, y + s / 2, 1, s / 3);
  }
  if (farm.maxHp > 1) {
    if (farm.maxHp * 3 <= s - 2) {
      for (let i = 0; i < farm.maxHp; i++) {
        ctx.fillStyle = i < farm.hp ? "#ffffff" : "rgba(0,0,0,0.5)";
        ctx.fillRect(x + 2 + i * 3, y + s - 4, 2, 2);
      }
    } else {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(x + 2, y + s - 4, s - 4, 2);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 2, y + s - 4, Math.max(1, Math.round(((s - 4) * farm.hp) / farm.maxHp)), 2);
    }
  }
  if (mine) {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + s - 3, y + 1, 2, 2);
  }
}

/** Where a walker is drawn: partway from its last tile to this one. */
export function placeOf(m: { x: number; y: number; px: number; py: number; movedAt: number }, t: number, step: number): [number, number] {
  const k = Math.max(0, Math.min(1, (t - m.movedAt) / step));
  return [m.px + (m.x - m.px) * k, m.py + (m.y - m.py) * k];
}

/** Seconds a hunter's step takes just now. */
export const stepOf = (w: Wolf, t: number) => HUNTERS[w.kind].step * (t < w.sprintUntil ? SPRINT_PACE : 1);

function facing(m: { x: number; y: number; px: number; py: number }): Dir {
  if (m.x > m.px) return "right";
  if (m.x < m.px) return "left";
  if (m.y < m.py) return "up";
  return "down";
}

/** A little name over someone else's animal (online). */
function nameTag(ctx: CanvasRenderingContext2D, name: string, cx: number, top: number, colour: string) {
  ctx.font = "bold 9px monospace";
  const width = Math.ceil(ctx.measureText(name).width) + 4;
  ctx.fillStyle = "rgba(0,0,0,0.65)";
  ctx.fillRect(Math.round(cx - width / 2), top - 10, width, 10);
  ctx.fillStyle = colour;
  ctx.fillText(name, Math.round(cx - width / 2) + 2, top - 2);
}

function drawSheep(ctx: CanvasRenderingContext2D, s: Sheep, t: number, mine: boolean, name: string | null) {
  const [fx, fy] = placeOf(s, t, SHEEP_STEP);
  const x = Math.round(fx * T);
  const y = Math.round(fy * T);
  const dir = s.alive ? facing(s) : "down";
  // Just set free: it flickers while it can't be caught.
  if (s.alive && t < s.safeUntil && Math.floor(t * 8) % 2 === 0) return;
  // Legs, then the fleece (a lumpy white cloud), then the dark face toward where it's going.
  ctx.fillStyle = "#2c2622";
  ctx.fillRect(x + 4, y + 12, 2, 3);
  ctx.fillRect(x + 10, y + 12, 2, 3);
  ctx.fillStyle = "#5b5348";
  ctx.fillRect(x + 2, y + 3, 12, 10);
  ctx.fillRect(x + 3, y + 2, 10, 12);
  ctx.fillStyle = s.alive ? "#f4f1ea" : "#b9b3a8";
  ctx.fillRect(x + 3, y + 3, 10, 10);
  ctx.fillRect(x + 4, y + 2, 8, 1);
  ctx.fillStyle = s.alive ? "#ddd6c8" : "#9d978c";
  ctx.fillRect(x + 4, y + 10, 8, 2);
  ctx.fillStyle = s.alive ? "#ffffff" : "#cdc7bc";
  ctx.fillRect(x + 5, y + 4, 3, 2);
  const [hx, hy] = dir === "left" ? [0, 5] : dir === "right" ? [11, 5] : dir === "up" ? [6, 0] : [6, 10];
  ctx.fillStyle = "#3a3330";
  ctx.fillRect(x + hx, y + hy, 5, 5);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + hx + 1, y + hy + 1, 1, 1);
  ctx.fillRect(x + hx + 3, y + hy + 1, 1, 1);
  if (!s.alive) {
    // Penned: a rope round it, and now and then a call for help.
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(x + 2, y + 7, 12, 2);
    if (Math.floor(t * 1.5 + s.id) % 3 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(x + 11, y - 7, 6, 8);
      ctx.fillStyle = "#c0392b";
      ctx.fillRect(x + 13, y - 6, 2, 4);
      ctx.fillRect(x + 13, y - 1, 2, 1);
    }
  }
  if (mine) {
    // A yellow marker over your sheep.
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(x + 4, y - 7, 9, 2);
    ctx.fillRect(x + 6, y - 5, 5, 2);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + 5, y - 7, 7, 1);
    ctx.fillRect(x + 7, y - 5, 3, 1);
    ctx.fillRect(x + 8, y - 4, 1, 1);
  } else if (name) nameTag(ctx, name, x + 8, y - 1, "#ffffff");
}

/** Each hunter from above, facing down (its tail at the top): two canvas pixels a dot (the dragon, one). */
export const ART: Record<HunterKind, string[]> = {
  wolf: [
    "................",
    ".......kk.......",
    "......kllk......",
    "......kggk......",
    "......kddk......",
    "....kkkddkkk....",
    "...kgggddgggk...",
    "..kkgggddgggkk..",
    "..kgkggddggkgk..",
    "...kgggddgggk...",
    "...kgggddgggk...",
    "..kkgggddgggkk..",
    "..kdk.kggk.kdk..",
    "...kkgeggegkk...",
    "....kgllllgk....",
    ".....klnnlk.....",
  ],
  bear: [
    "................",
    ".kkk..kkkk..kkk.",
    "kpppkkbbbbkkpppk",
    "kcpkbbhhhhbbkpck",
    ".kkbbhhddhhbbkk.",
    "..kbbhhddhhbbk..",
    "..kbbbbddbbbbk..",
    ".kkokbbddbbkokk.",
    ".koiokbddbkoiok.",
    "kpkookkkkkkookpk",
    "kppkkbbhhbbkkppk",
    "kcpkbbbbbbbbkpck",
    ".kkkbebbbbebkkk.",
    "...kbbmmmmbbk...",
    "....kbmnnmbk....",
    ".....kknnkk.....",
  ],
  shark: [
    "...kk......kk...",
    "....kk....kk....",
    ".....kk..kk.....",
    "......kkkk......",
    ".......kk.......",
    "......kggk......",
    "......kggk......",
    ".....kggggk.....",
    ".....kgddgk.....",
    "....kggddggk....",
    "..kkkggddggkkk..",
    ".kggggggggggggk.",
    "..kk.kggggk.kk..",
    "....kgeggegk....",
    ".....kggggk.....",
    "......kllk......",
  ],
  // The dragon at twice the detail: 32 dots across, one canvas pixel each.
  dragon: [
    "...............kdrk.............",
    ".......k.......kdrrk....k.......",
    "...k..kdk.....kdrrrrk..kdk..k...",
    "..kdkkkdk......kkdrk...kdkkkdk..",
    "..kdkmdk........kdrk....kdmkdk..",
    "..kdkmdmkk.kk..kdrrkk.kkmdmkdk..",
    "..kdmwdwmmkmmk.kdrrmmkmmwdwmdk..",
    ".kkdwwdwwwmwmkkdrrkmwmwwwdwwdkk.",
    "kmmdwwdwwwwwmrrrrrrmwwwwwdwwdmmk",
    "kdwdwdwwwwwwmrryyhrmwwwwwwdwdwdk",
    "kdwdwdwwwwwwrrroohrrwwwwwwdwdwdk",
    ".kddwdwwwwwwrrrrrhrrwwwwwwdwddk.",
    ".kdddwwwwwrrrrryyhrrrrwwwwwdddk.",
    ".kmddwwmrrddrrroohrrddrrmwwddmk.",
    ".kmddmrrddkkdrrrrhrrkkddrrmddmk.",
    "..kmdrddkk.kdrryyhrrk.kkddrdmk..",
    ".kckddkk...kdrroohrrk...kkddkck.",
    "..k.kk......kdrrrhrk......kk.k..",
    "..........k.kdryyhrk.k..........",
    ".........kck.kdoork.kck.........",
    "..........kckkdrrrkkck..........",
    "...........kckdyyrkck...........",
    "...........kcorrrrock...........",
    "............kdrrrrrk............",
    "...........kdddrrddrk...........",
    "..........kdrerrrrerrk..........",
    "..........kdkdrrrrrkdk..........",
    "...........k.kdrrrk.k...........",
    ".............kdrrrk.............",
    ".............kdnnrk.............",
    "..............kkkk..............",
    "................................",
  ],
};
/** The dragon's other wing beat: wings raised and drawn in. */
export const DRAGON_FLAP = [
  "...............kdrk.............",
  ".....k...k.....kdrrk..k...k.....",
  "....kdkkkdk...kdrrrrkkdkkkdk....",
  "....kdkmkdk....kkdrk.kdkmkdk....",
  "....kdkmmdk.....kdrk.kdmmkdk....",
  "....kkdwdmkkk..kdrrkkkmdwdkk....",
  "...kmmdwdwmmmk.kdrrmmmwdwdmmk...",
  "...kdwdwdwwwmkkdrrkmwwwdwdwdk...",
  "...kdwdwdwwwmrrrrrrmwwwdwdwdk...",
  "....kddwdwwwmrryyhrmwwwdwddk....",
  "....kmdwdwwwrrroohrrwwwdwdmk....",
  "....kmdwdwwwrrrrrhrrwwwdwdmk....",
  ".....kddwrrdrrryyhrrdrrwddk.....",
  ".....kmdrkdkdrroohrrkdkddmk.....",
  ".....kcdddkkdrrrrhrrkkdddck.....",
  "......kkkk.kdrryyhrrk.kkkk......",
  "...........kdrroohrrk...........",
  "............kdrrrhrk............",
  "..........k.kdryyhrk.k..........",
  ".........kck.kdoork.kck.........",
  "..........kckkdrrrkkck..........",
  "...........kckdyyrkck...........",
  "...........kcorrrrock...........",
  "............kdrrrrrk............",
  "...........kdddrrddrk...........",
  "..........kdrerrrrerrk..........",
  "..........kdkdrrrrrkdk..........",
  "...........k.kdrrrk.k...........",
  ".............kdrrrk.............",
  ".............kdnnrk.............",
  "..............kkkk..............",
  "................................",
];
export const COLOURS: Record<HunterKind, Record<string, string>> = {
  wolf: { k: "#25282c", g: "#858b92", d: "#5a6067", l: "#d0d3d6", e: "#ffd23f", n: "#111111" },
  bear: { k: "#1e1209", b: "#7b4a25", d: "#5a3417", h: "#93602f", p: "#3a2210", c: "#efe3c6", o: "#4a2a12", i: "#d98f7a", e: "#0b0b0b", m: "#d2a774", n: "#0b0b0b" },
  shark: { k: "#1d2b33", g: "#6f8796", d: "#3e5260", l: "#a9bcc8", e: "#111111", n: "#111111" },
  dragon: { k: "#24060a", r: "#b3221f", d: "#701012", h: "#e2483a", y: "#f2c14e", o: "#c98a2a", c: "#efe3c6", e: "#ffe14a", w: "#f0904e", m: "#c4552f", n: "#140204" },
};
/** Asleep: darker, eyes shut. */
export const asleepOf = (c: Record<string, string>, k: HunterKind): Record<string, string> =>
  k === "wolf"
    ? { ...c, g: "#646a71", d: "#474c52", l: "#a7abb0", e: c.k }
    : k === "bear"
      ? { ...c, b: "#5e3a1e", h: "#6f4824", d: "#472912", m: "#a8865e", e: c.k }
      : k === "dragon"
        ? { ...c, r: "#7e1a18", h: "#9a2c24", d: "#4f0b0d", w: "#b0623a", m: "#8a3b22", y: "#b8913a", o: "#8f6420", e: c.k }
        : { ...c, g: "#566a77", d: "#33434e", e: c.k };
const sprites = new Map<string, HTMLCanvasElement>();

/**
 * A hunter turned to face a way (drawn once and kept); with `shade`, just its
 * outline in see-through black, for the shadow a flier casts.
 */
export function sprite(kind: HunterKind, dir: Dir, asleep: boolean, beat = 0, shade = false): HTMLCanvasElement {
  const key = kind + dir + (asleep ? "z" : "") + beat + (shade ? "s" : "");
  const kept = sprites.get(key);
  if (kept) return kept;
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  const colours = asleep ? asleepOf(COLOURS[kind], kind) : COLOURS[kind];
  const art = kind === "dragon" && beat ? DRAGON_FLAP : ART[kind];
  // 16 dots across at two pixels a dot, or 32 at one.
  const n = art.length;
  const dot = 32 / n;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      // Which dot of the facing-down drawing lands here.
      const [row, col] = dir === "down" ? [y, x] : dir === "up" ? [n - 1 - y, x] : dir === "right" ? [x, y] : [n - 1 - x, y];
      const ch = art[row][col];
      if (ch === ".") continue;
      ctx.fillStyle = shade ? "rgba(0,0,0,0.24)" : colours[ch];
      ctx.fillRect(x * dot, y * dot, dot, dot);
    }
  sprites.set(key, c);
  return c;
}

function drawHunter(ctx: CanvasRenderingContext2D, w: Wolf, f: Flock, mine: boolean, name: string | null) {
  const kind = HUNTERS[w.kind];
  const sprinting = f.t < w.sprintUntil;
  const [fx, fy] = placeOf(w, f.t, stepOf(w, f.t));
  const x = Math.round(fx * T);
  const y = Math.round(fy * T);
  const dir = facing(w);
  const asleep = f.t < RELEASE;
  const across = dir === "left" || dir === "right";
  const [dx, dy] = DV[dir];
  if (kind.swims) {
    // A wake on the water round a shark.
    const beat = Math.floor(f.t * 4) % 2;
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    if (across) {
      const back = dx > 0 ? x - 3 : x + 2 * T;
      ctx.fillRect(back, y + 6 + beat, 3, 1);
      ctx.fillRect(back, y + 25 - beat, 3, 1);
    } else {
      const back = dy > 0 ? y - 3 : y + 2 * T;
      ctx.fillRect(x + 6 + beat, back, 1, 3);
      ctx.fillRect(x + 25 - beat, back, 1, 3);
    }
  }
  // Speed lines behind a sprinting hunter.
  if (sprinting) {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    for (let i = 0; i < 3; i++) {
      if (across) ctx.fillRect(x + (dx > 0 ? -7 : 2 * T + 1), y + 9 + i * 6, 6, 1);
      else ctx.fillRect(x + 9 + i * 6, y + (dy > 0 ? -7 : 2 * T + 1), 1, 6);
    }
  }
  // A shadow (a flier's is its own shape, cast on the ground below it), then the hunter.
  const beat = kind.flies && !asleep ? Math.floor(f.t * 5 + w.id) % 2 : 0;
  if (kind.flies) ctx.drawImage(sprite(w.kind, dir, asleep, beat, true), x + 4, y + (asleep ? 2 : 6));
  else {
    ctx.fillStyle = kind.swims ? "rgba(0,20,40,0.25)" : "rgba(0,0,0,0.18)";
    ctx.fillRect(x + 6, y + 6, 22, 22);
  }
  ctx.drawImage(sprite(w.kind, dir, asleep, beat), x, y - (kind.flies && !asleep ? 3 : 0));
  // Fire: flames from its jaws, out to the length of its reach.
  if (kind.range && kind.range > 1 && f.t < w.nextBite - kind.bite + 0.25) {
    const reach = kind.range * T;
    for (let i = 0; i < 10; i++) {
      const along = 3 + ((i * 7 + Math.floor(f.t * 40)) % reach);
      const side = ((i * 5) % 9) - 4;
      ctx.fillStyle = i % 3 === 0 ? "#fff3b0" : i % 3 === 1 ? "#ffb02e" : "#e2531d";
      const size = 4 - Math.floor((along / reach) * 2);
      const fx2 = across ? (dx > 0 ? x + 2 * T + along - 3 : x - along) : x + T + side;
      const fy2 = across ? y + T + side : dy > 0 ? y + 2 * T + along - 3 : y - along;
      ctx.fillRect(fx2, fy2, size, size);
    }
  } else if (kind.damage > 0 && f.t < w.nextBite - kind.bite + 0.18) {
    // A bite: a white snap in front of it.
    ctx.fillStyle = w.kind === "bear" ? "#ffe3b0" : "#ffffff";
    const bx = across ? (dx > 0 ? x + 2 * T : x - 5) : x + 10;
    const by = across ? y + 10 : dy > 0 ? y + 2 * T : y - 5;
    for (let i = 0; i < 3; i++) ctx.fillRect(across ? bx + (i % 2) * 2 : bx + i * 4, across ? by + i * 4 : by + (i % 2) * 2, 3, 3);
  }
  // Asleep: z's; stung or shocked: stars.
  ctx.font = "bold 10px monospace";
  if (asleep) {
    ctx.fillStyle = "#ffffff";
    ctx.fillText("z", x + 24, y + 6 - ((f.t * 4) % 4));
  }
  if (f.t < w.stunUntil) {
    ctx.fillStyle = "#ffd23f";
    for (let i = 0; i < 3; i++) {
      const a = f.t * 6 + (i * Math.PI * 2) / 3;
      ctx.fillRect(x + T + Math.cos(a) * 12 - 1, y + 2 + Math.sin(a) * 4, 3, 3);
    }
  }
  if (mine) {
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(x + 11, y - 8, 11, 2);
    ctx.fillRect(x + 13, y - 6, 7, 2);
    ctx.fillStyle = "#ff6b4a";
    ctx.fillRect(x + 12, y - 8, 9, 1);
    ctx.fillRect(x + 14, y - 6, 5, 1);
    ctx.fillRect(x + 16, y - 5, 1, 1);
  } else if (name) nameTag(ctx, name, x + T, y - 1, "#ffb3a3");
}

/** What's drawn over the map for the person playing: their pilot id, and the names of the others (online). */
export interface FlockView {
  me: string;
  names: Record<string, string>;
  /** The farm (or upgrade) picked, for the outlines round your sheep. */
  choice: BuildId;
  /** Letters on the outlines (on a keyboard). */
  keys: boolean;
}

/** Where each round's nuggets started (found once). */
const nuggetSpots = new WeakMap<Flock, number[]>();

export function drawFlock(ctx: CanvasRenderingContext2D, f: Flock, ground: HTMLCanvasElement, cam: { x: number; y: number }, view: FlockView) {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.fillStyle = "#2b2b2b";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  ctx.drawImage(ground, 0, 0);
  // Lava glows, a few bright spots moving about.
  if (f.terrain === "volcano" || f.terrain === "lair") {
    const beat = Math.floor(f.t * 3);
    ctx.fillStyle = "#ffe08a";
    for (let k = 0; k < f.ground.length; k++) {
      if (f.ground[k] !== GROUND.lava || (k * 7 + beat) % 11 !== 0) continue;
      const x = k % f.w;
      ctx.fillRect(x * T + ((k + beat) % 10) + 3, ((k - x) / f.w) * T + ((k * 3 + beat) % 10) + 3, 2, 2);
    }
  }
  const mine = (m: { pilot: string | null; player: boolean }) => m.player && (m.pilot ?? "me") === view.me;
  const nameOf = (m: { pilot: string | null; player: boolean }) => (m.player && m.pilot && m.pilot !== view.me ? (view.names[m.pilot] ?? null) : null);
  // Gold nuggets still lying about (where they were at the start; picked ones are gone).
  let spots = nuggetSpots.get(f);
  if (!spots) {
    spots = [];
    for (let k = 0; k < f.ground.length; k++) if (f.ground[k] === GROUND.gold) spots.push(k);
    nuggetSpots.set(f, spots);
  }
  for (const k of spots) {
    if (f.ground[k] !== GROUND.gold) continue;
    const nx = (k % f.w) * T;
    const ny = Math.floor(k / f.w) * T;
    ctx.fillStyle = "#6a4a10";
    ctx.fillRect(nx + 4, ny + 6, 8, 6);
    ctx.fillRect(nx + 5, ny + 5, 6, 8);
    ctx.fillStyle = "#e8b31f";
    ctx.fillRect(nx + 5, ny + 6, 6, 5);
    ctx.fillStyle = "#ffe26a";
    ctx.fillRect(nx + 6, ny + 6, 3, 2);
    if (Math.floor(f.t * 2 + k) % 5 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(nx + 6, ny + 6, 1, 1);
      ctx.fillRect(nx + 11, ny + 4, 1, 1);
    }
  }
  for (const fm of f.farms.values()) {
    const owner = f.sheep[fm.owner];
    drawFarm(ctx, fm, Boolean(owner && mine(owner)), f.t);
  }
  // Where your farm would go, for each of I J K L (or, for an upgrade, which of your farms beside you it would go on).
  const me = f.sheep.find(mine);
  if (me?.alive) {
    ctx.font = "bold 9px monospace";
    ctx.lineWidth = 1;
    for (const dir of ["up", "left", "down", "right"] as Dir[]) {
      let box: { x: number; y: number; size: number } | null = null;
      let ok = false;
      let next: string | null = null;
      if (isUpgrade(view.choice)) {
        const farm = farmBeside(f, me, dir);
        const up = farm ? FARMS[farm.kind].upgrade : undefined;
        if (!farm || farm.owner !== me.id || !up) continue;
        box = farm;
        next = FARMS[up.to].emoji;
        ok = !whyNotUpgrade(f, me, dir);
      } else {
        const size = FARMS[view.choice].size;
        box = { ...farmSpot(me.x, me.y, dir, size), size };
        ok = !whyNotBuild(f, me, dir, view.choice);
      }
      ctx.strokeStyle = ok ? (isUpgrade(view.choice) ? "rgba(255,225,74,0.9)" : "rgba(255,255,255,0.55)") : "rgba(160,30,20,0.35)";
      ctx.strokeRect(box.x * T + 1.5, box.y * T + 1.5, box.size * T - 3, box.size * T - 3);
      if (view.keys && ok) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText(ACT_LETTER[dir], box.x * T + (box.size * T) / 2 - 3, box.y * T + (box.size * T) / 2 + 3);
      }
      // An upgrade: what it would turn into, over the farm.
      if (next) {
        ctx.globalAlpha = ok ? 1 : 0.5;
        ctx.fillText(next, box.x * T + (box.size * T) / 2 - 5, box.y * T - 1);
        ctx.globalAlpha = 1;
      }
    }
  }
  if (f.quest) drawQuestSpots(ctx, f);
  for (const s of f.sheep) if (!s.alive) drawSheep(ctx, s, f.t, mine(s), nameOf(s));
  for (const s of f.sheep) if (s.alive) drawSheep(ctx, s, f.t, mine(s), nameOf(s));
  if (f.quest) drawCarried(ctx, f);
  // Sharks under everything on land; then the rest.
  for (const w of f.wolves) if (w.kind === "shark") drawHunter(ctx, w, f, mine(w), nameOf(w));
  for (const w of f.wolves) if (w.kind !== "shark") drawHunter(ctx, w, f, mine(w), nameOf(w));
  ctx.restore();
  if (f.quest) drawQuestPointers(ctx, f, cam);
}

/** A quest's flag colours (by number), and its items' and drops' pairs. */
const QUEST_COLOURS = ["#e8453c", "#3f8fe0", "#f2cf3c", "#5cbf4a", "#9a4fc4", "#f08a2c"];

/** A quest's spots on the map: flags on poles (numbered in order), things to pick up, and where they go. Ones to go to now pulse; later ones are faint. */
function drawQuestSpots(ctx: CanvasRenderingContext2D, f: Flock) {
  const q = f.quest!;
  const pulse = 0.5 + 0.5 * Math.sin(f.t * 5);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  q.spots.forEach((sp, i) => {
    if (sp.held || (sp.kind === "item" && sp.done)) return;
    const live = questLive(q, i);
    const cx = sp.x * T + T / 2;
    const cy = sp.y * T + T / 2;
    ctx.globalAlpha = sp.done ? 0.55 : live ? 1 : 0.4;
    if (live) {
      // A ring on the ground round it (the 3 × 3 tiles that count as there).
      ctx.strokeStyle = `rgba(255,225,74,${0.45 + 0.45 * pulse})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(sp.x * T - T + 1, sp.y * T - T + 1, 3 * T - 2, 3 * T - 2);
    }
    if (sp.kind === "flag") {
      const colour = sp.done ? "#ffd166" : QUEST_COLOURS[(sp.n < 0 ? i : sp.n) % QUEST_COLOURS.length];
      // Pole and pennant.
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(cx - 5, cy - 14, 2, 20);
      ctx.fillStyle = "#6b5a44";
      ctx.fillRect(cx - 7, cy + 5, 6, 2);
      const wave = Math.round(Math.sin(f.t * 6 + i) * 1.5);
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.moveTo(cx - 3, cy - 14);
      ctx.lineTo(cx + 9 + wave, cy - 10);
      ctx.lineTo(cx - 3, cy - 6);
      ctx.closePath();
      ctx.fill();
      if (sp.n >= 0 && q.ordered) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px monospace";
        ctx.fillText(String(sp.n + 1), cx + 2, cy - 10);
      }
      if (sp.done) {
        ctx.fillStyle = "#2e7d32";
        ctx.font = "bold 10px monospace";
        ctx.fillText("✓", cx + 6, cy + 2);
      }
    } else {
      const pair = sp.n >= 0 ? QUEST_COLOURS[sp.n % QUEST_COLOURS.length] : null;
      if (sp.kind === "drop") {
        ctx.fillStyle = "rgba(0,0,0,0.28)";
        ctx.fillRect(cx - 9, cy + 4, 18, 4);
      } else {
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 6, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (sp.kind === "drop") drawDropArt(ctx, sp.item ?? "bell", cx, cy);
      else drawItemArt(ctx, sp.item ?? "bell", cx, cy - (live ? Math.round(pulse * 2) : 0));
      if (pair || (sp.kind === "drop" && (sp.need ?? 1) > 1)) {
        // Which item goes where (the same number and colour), or how many it still wants.
        const label = pair ? String(sp.n + 1) : `${sp.got ?? 0}/${sp.need}`;
        ctx.font = "bold 8px monospace";
        const wd = ctx.measureText(label).width + 4;
        ctx.fillStyle = pair ?? "rgba(0,0,0,0.7)";
        ctx.fillRect(cx + 5, cy - 14, wd, 9);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(label, cx + 5 + wd / 2, cy - 9.5);
      }
    }
  });
  ctx.globalAlpha = 1;
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
}

/** Something to carry in a quest, a little pixel picture centred on (cx, cy). */
function drawItemArt(ctx: CanvasRenderingContext2D, item: QuestItemId, cx: number, cy: number) {
  const x = Math.round(cx) - 6;
  const y = Math.round(cy) - 6;
  const px = (c: string, dx: number, dy: number, w = 1, h = 1) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  if (item === "bell") {
    px("#7a5a12", 5, 1, 2, 1);
    px("#e8b31f", 3, 2, 6, 2);
    px("#e8b31f", 2, 4, 8, 4);
    px("#ffe26a", 3, 3, 2, 3);
    px("#7a5a12", 1, 8, 10, 2);
    px("#5a3a10", 5, 10, 2, 2);
  } else if (item === "churn") {
    px("#6b737b", 3, 0, 6, 2);
    px("#a7afb6", 2, 2, 8, 9);
    px("#d6dce1", 3, 3, 2, 7);
    px("#6b737b", 2, 6, 8, 1);
    px("#6b737b", 1, 3, 1, 3);
    px("#6b737b", 10, 3, 1, 3);
  } else if (item === "letter") {
    px("#8a8f96", 0, 2, 12, 9);
    px("#f4f1ea", 1, 3, 10, 7);
    px("#b8bec4", 1, 3, 5, 1);
    px("#b8bec4", 6, 3, 5, 1);
    px("#b8bec4", 3, 4, 2, 1);
    px("#b8bec4", 7, 4, 2, 1);
    px("#b8bec4", 5, 5, 2, 1);
    px("#e2453c", 5, 6, 2, 2);
  } else if (item === "lantern") {
    px("#3a2a1a", 5, 0, 2, 2);
    px("#3a2a1a", 3, 2, 6, 1);
    px("#e2453c", 2, 3, 8, 7);
    px("#ffd166", 4, 4, 4, 5);
    px("#3a2a1a", 3, 10, 6, 1);
  } else {
    // A golden egg.
    px("#8a6410", 4, 0, 4, 1);
    px("#e8b31f", 3, 1, 6, 2);
    px("#e8b31f", 2, 3, 8, 6);
    px("#e8b31f", 3, 9, 6, 2);
    px("#ffe26a", 4, 2, 2, 4);
    px("#ffffff", 4, 2, 1, 1);
    px("#b8862b", 7, 7, 2, 2);
  }
}

/** Where a quest's things go: the barn, a mailbox, the camp's tent, or the nest. */
function drawDropArt(ctx: CanvasRenderingContext2D, item: QuestItemId, cx: number, cy: number) {
  const x = Math.round(cx) - 8;
  const y = Math.round(cy) - 10;
  const px = (c: string, dx: number, dy: number, w = 1, h = 1) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  const drop = QUEST_ITEMS[item].drop;
  if (drop === "🏠") {
    // A red barn.
    for (let i = 0; i < 5; i++) px("#7a2a1a", 8 - i * 2, 2 + i, 1 + i * 4, 1);
    px("#c8342a", 1, 7, 14, 9);
    px("#f4f1ea", 1, 7, 14, 1);
    px("#5a1a10", 6, 10, 4, 6);
    px("#f4f1ea", 6, 10, 4, 1);
    px("#f4f1ea", 7, 11, 1, 5);
  } else if (drop === "📮") {
    // A mailbox on a post.
    px("#5a3a1b", 7, 9, 2, 9);
    px("#3f6fb0", 2, 3, 12, 7);
    px("#5a8fd8", 3, 4, 10, 2);
    px("#1d3f70", 3, 7, 10, 1);
    px("#e2453c", 13, 1, 1, 4);
    px("#e2453c", 13, 1, 3, 2);
  } else if (drop === "⛺") {
    // A tent with a fire beside it.
    for (let i = 0; i < 8; i++) px("#3f8f4a", 7 - i, 4 + i, 2 + i * 2, 1);
    px("#2a5a30", 7, 7, 2, 5);
    px("#ff8a2a", 14, 13, 2, 3);
    px("#ffd166", 14, 14, 1, 1);
  } else {
    // A twig nest.
    px("#6b4a2a", 1, 11, 14, 4);
    px("#8a6440", 2, 10, 12, 2);
    px("#4a3018", 3, 12, 10, 1);
    px("#8a6440", 0, 12, 2, 1);
    px("#8a6440", 14, 12, 2, 1);
  }
}

/** What your sheep carries, held up over its head. */
function drawCarried(ctx: CanvasRenderingContext2D, f: Flock) {
  const q = f.quest!;
  if (q.carrying < 0) return;
  const sp = q.spots[q.carrying];
  const carrier = f.sheep.find((s) => s.player) ?? f.sheep[0];
  const [x, y] = placeOf(carrier, f.t, SHEEP_STEP);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  drawItemArt(ctx, sp.item ?? "bell", x + T / 2, y - 15);
  if (sp.n >= 0) {
    ctx.fillStyle = QUEST_COLOURS[sp.n % QUEST_COLOURS.length];
    ctx.fillRect(x + T / 2 + 6, y - 22, 7, 8);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 7px monospace";
    ctx.fillText(String(sp.n + 1), x + T / 2 + 9.5, y - 17.5);
  }
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
}

/** Arrows at the edge of the view pointing to the quest spots to go to now that are off screen. */
function drawQuestPointers(ctx: CanvasRenderingContext2D, f: Flock, cam: { x: number; y: number }) {
  const q = f.quest!;
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  q.spots.forEach((sp, i) => {
    if (!questLive(q, i)) return;
    const sx = sp.x * T + T / 2 - cam.x;
    const sy = sp.y * T + T / 2 - cam.y;
    if (sx >= 0 && sy >= 0 && sx <= vw && sy <= vh) return;
    const cx = vw / 2;
    const cy = vh / 2;
    const dx = sx - cx;
    const dy = sy - cy;
    const scale = Math.min((vw / 2 - 14) / Math.max(1e-6, Math.abs(dx)), (vh / 2 - 14) / Math.max(1e-6, Math.abs(dy)));
    const ax = cx + dx * scale;
    const ay = cy + dy * scale;
    const a = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(a);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-7, -8);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffe14a";
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.font = "11px serif";
    const icon = sp.kind === "flag" ? "🚩" : sp.kind === "item" ? QUEST_ITEMS[sp.item ?? "bell"].emoji : QUEST_ITEMS[sp.item ?? "bell"].drop;
    ctx.fillText(icon, ax - Math.cos(a) * 16, ay - Math.sin(a) * 16);
  });
  ctx.textAlign = "start";
  ctx.textBaseline = "alphabetic";
}

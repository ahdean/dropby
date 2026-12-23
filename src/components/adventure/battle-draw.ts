import {
  BUILDS,
  CASTLES,
  FOUNTAIN_R,
  MOON,
  NEUTRAL,
  PAINTS,
  SUN,
  BATTLE_MAPS,
  TIER,
  UNITS,
  buildSpot,
  isSwitch,
  centre,
  farmBonus,
  farmZone,
  isHero,
  isSheepBuilt,
  paintTarget,
  roleOf,
  shockPairs,
  vinePairs,
  stepTime,
  upgradeOf,
  vulnerable,
  whyNotBuild,
  type BBuilding,
  type BUnit,
  type Battle,
  type BuildChoice,
  type BuildId,
  type CastleKind,
  type Shot,
  type Side,
  type Team,
} from "@/lib/adventure/battle";
import { GROUND, type Dir, type HunterKind } from "@/lib/adventure/flock";
import { ACT_LETTER, ART, COLOURS, T, drawGround, placeOf, sprite } from "./flock-draw";

/**
 * Drawing Flock & Fangs: Battle on a canvas: the ground (once a game, the
 * chase game's own ground and rocks), then each frame the bases, the
 * sheep's buildings, the fighters, the heroes, strikes in flight and health
 * bars, and a little map of the whole thing in a corner.
 */

export const TEAM_COLOUR: Record<Team, string> = { 0: "#4aa3ff", 1: "#ff5a4a" };
const TEAM_DARK: Record<Team, string> = { 0: "#1d4f86", 1: "#7d1d14" };
/** The money-farm zones, deeper gold toward the other side's base. */
const ZONE_TINT = ["rgba(0,0,0,0)", "rgba(255,226,106,0.07)", "rgba(255,210,63,0.13)", "rgba(255,190,40,0.19)", "rgba(255,170,20,0.26)"];

/** The ground, drawn once a game (with each side's fountain). */
export function drawBattleGround(b: Battle): HTMLCanvasElement {
  const c = drawGround({ w: b.w, h: b.h, ground: b.ground, terrain: b.terrain, wolves: [] });
  const ctx = c.getContext("2d")!;
  for (const team of [SUN, MOON] as Team[]) {
    const f = b.fountains[team];
    const cx = f.x * T;
    const cy = f.y * T;
    // A ring of stones round a pool: blue water for the Flock, a dark moon pool for the Fangs.
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.arc(cx, cy, FOUNTAIN_R * T, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = TEAM_COLOUR[team];
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#8a8f96";
    ctx.beginPath();
    ctx.arc(cx, cy, 1.7 * T, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team === SUN ? "#3f8fd8" : "#3a2a5a";
    ctx.beginPath();
    ctx.arc(cx, cy, 1.3 * T, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team === SUN ? "#9fd3ff" : "#b08ae0";
    ctx.fillRect(cx - 8, cy - 4, 6, 2);
    ctx.fillRect(cx + 3, cy + 3, 5, 2);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? "#6b7077" : "#a3a8ae";
      ctx.fillRect(Math.round(cx + Math.cos(a) * 1.55 * T) - 2, Math.round(cy + Math.sin(a) * 1.55 * T) - 2, 4, 4);
    }
  }
  if (b.map === "lair") drawHoard(ctx, b);
  drawHills(ctx, b);
  return c;
}

/** The Dragon's Lair's hoard: gold coins heaped on the island in the middle, with a few chests and gems. */
function drawHoard(ctx: CanvasRenderingContext2D, b: Battle) {
  const cx = b.w / 2;
  const cy = b.h / 2;
  for (let y = Math.floor(cy - 13); y <= cy + 13; y++)
    for (let x = Math.floor(cx - 13); x <= cx + 13; x++) {
      const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (r >= 12.5 || b.land[y * b.w + x]) continue;
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      const px = x * T;
      const py = y * T;
      ctx.fillStyle = (x + y) % 2 ? "#b8862b" : "#c4922f";
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = "#e8b84a";
      for (let i = 0; i < 4; i++) ctx.fillRect(px + ((hash >> (i * 3)) % 12) + 1, py + ((hash >> (i * 3 + 5)) % 12) + 1, 3, 2);
      ctx.fillStyle = "#ffe08a";
      if (hash % 3 === 0) ctx.fillRect(px + ((hash >> 7) % 12) + 2, py + ((hash >> 11) % 12) + 2, 1, 1);
      if (hash % 37 === 0) {
        // A chest.
        ctx.fillStyle = "#5a3a1b";
        ctx.fillRect(px + 2, py + 5, 12, 8);
        ctx.fillStyle = "#e8b84a";
        ctx.fillRect(px + 2, py + 8, 12, 1);
        ctx.fillRect(px + 7, py + 7, 2, 3);
      } else if (hash % 29 === 0) {
        ctx.fillStyle = hash % 2 ? "#e2453c" : "#3f8fe0";
        ctx.fillRect(px + 6, py + 6, 4, 4);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px + 6, py + 6, 1, 1);
      }
    }
}

/** High ground: a lighter wash the higher it is, a dark cliff edge (and shadow below) where it drops, and steps on the ramps. */
function drawHills(ctx: CanvasRenderingContext2D, b: Battle) {
  const { w, h } = b;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * w + x;
      const ht = b.height[k];
      if (!ht) continue;
      const px = x * T;
      const py = y * T;
      ctx.fillStyle = `rgba(255,244,214,${Math.min(0.4, ht <= 2 ? 0.09 * ht : 0.18 + 0.055 * (ht - 2))})`;
      ctx.fillRect(px, py, T, T);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx;
        if (b.height[n] >= ht || b.ramp[k] || b.ramp[n]) continue;
        // The cliff's lip on this tile, and its shadow on the one below.
        ctx.fillStyle = "rgba(40,28,16,0.75)";
        if (dx === 1) ctx.fillRect(px + T - 3, py, 3, T);
        if (dx === -1) ctx.fillRect(px, py, 3, T);
        if (dy === 1) ctx.fillRect(px, py + T - 4, T, 4);
        if (dy === -1) ctx.fillRect(px, py, T, 2);
        ctx.fillStyle = "rgba(0,0,0,0.22)";
        if (dy === 1) ctx.fillRect(nx * T, ny * T, T, 5);
        if (dx === 1) ctx.fillRect(nx * T, ny * T, 4, T);
      }
      if (b.ramp[k]) {
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        for (let i = 2; i < T; i += 5) ctx.fillRect(px + 1, py + i, T - 2, 2);
        ctx.fillStyle = "rgba(90,60,30,0.3)";
        for (let i = 4; i < T; i += 5) ctx.fillRect(px + 1, py + i, T - 2, 1);
      }
    }
}

/** The little map's ground: a pixel or two a tile. */
export function drawMiniGround(b: Battle): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = b.w;
  c.height = b.h;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(b.w, b.h);
  for (let k = 0; k < b.w * b.h; k++) {
    const g = b.ground[k];
    const [r, gg, bb] =
      g === GROUND.void
        ? [24, 34, 56]
        : g === GROUND.water || g === GROUND.bridge
          ? [52, 110, 170]
          : g === GROUND.lava
            ? [190, 70, 30]
            : g === GROUND.obstacle
              ? [30, 50, 30]
              : g === GROUND.dirt
                ? [150, 130, 95]
                : g === GROUND.sand
                  ? [190, 175, 130]
                  : [80, 120, 70];
    const lift = 1 + 0.13 * Math.min(5, b.height[k]);
    img.data.set([Math.min(255, r * lift), Math.min(255, gg * lift), Math.min(255, bb * lift), 255], k * 4);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// --- Fighters ------------------------------------------------------------------------------------

/** Each fighter from above, facing down, one dot a pixel (16 across). The cubs are the wolf, drawn small. */
type MiniKind = "ram" | "slinger" | "bull" | "crow" | "boar" | "dog" | "llama" | "bat" | "adder" | "fox" | "badger" | "stag" | "mammoth" | "silverback" | "rhino" | "croc" | "knight" | "archer" | "golem" | "tree" | "monkey" | "ape";
const MINI_ART: Record<MiniKind, string[]> = {
  knight: [
    "................",
    "......pp........",
    ".....pmmp.......",
    "....mmmmmm......",
    "...mmssssmm.....",
    "...msssssssm....",
    "..sssssssssss...",
    "..sssssssssss...",
    "..mssssssssm.l..",
    "...mssssssm..l..",
    "....mhhhhm...l..",
    "....hhmmhh...l..",
    "....hmeemh...l..",
    "....hhhhhh..lll.",
    ".....hhhh....w..",
    "................",
  ],
  archer: [
    "................",
    "................",
    "......gggg......",
    ".....gggggg.....",
    "....gggggggg....",
    "....gggqgggg....",
    "....gggggggg....",
    ".....gggggg.....",
    "..b...ffff...b..",
    "...b..feef..b...",
    "....b.ffff.b....",
    ".....bbbbbb.....",
    ".......aa.......",
    ".......aa.......",
    ".......tt.......",
    "................",
  ],
  golem: [
    "................",
    "....rrrrrrrr....",
    "...rRRrRRRrRr...",
    "..rRRRRRRRRRRr..",
    "..rRrRRRRRRrRr..",
    "rrrRRRRRRRRRRrrr",
    "rRrRRRRggRRRRrRr",
    "rRrRRRRRRRRRRrRr",
    "rrrRRRRRRRRRRrrr",
    "..rRRRRRRRRRRr..",
    "...rRRRRRRRRr...",
    "....rRRggRRr....",
    "....rRggggRr....",
    ".....rRRRRr.....",
    "......rrrr......",
    "................",
  ],
  silverback: [
    "................",
    "....gggggggg....",
    "...gggggggggg...",
    "..ggssssssssgg..",
    "..gssssssssssg..",
    ".gggssssssssggg.",
    "gggggssssssggggg",
    "gg.gggggggggg.gg",
    "gg..gggggggg..gg",
    "gg..gggggggg..gg",
    "kk...gffffg...kk",
    ".....ffffff.....",
    ".....fekkef.....",
    ".....ffffff.....",
    "......fnnf......",
    "................",
  ],
  rhino: [
    "................",
    "......rrrr......",
    "....rrrrrrrr....",
    "...rrrrrrrrrr...",
    "..rrdrrrrrrdrr..",
    "..rrrrrrrrrrrr..",
    "..rrrrdrrdrrrr..",
    "..rrrrrrrrrrrr..",
    "..rrrrrrrrrrrr..",
    "...rrrrrrrrrr...",
    "..dd.rrrrrr.dd..",
    ".....rrrrrr.....",
    ".....rerrer.....",
    "......rrrr......",
    ".......hh.......",
    ".......hh.......",
  ],
  croc: [
    ".......cc.......",
    ".......cc.......",
    "......cddc......",
    "......cccc......",
    ".....cdccdc.....",
    "..c..cccccc..c..",
    "..cccccddccccc..",
    ".....cccccc.....",
    ".....cdccdc.....",
    "..c..cccccc..c..",
    "..cccccddccccc..",
    ".....ceccec.....",
    "......cccc......",
    "......tcct......",
    "......cccc......",
    "......tcct......",
  ],
  dog: [
    "................",
    "................",
    ".......kk.......",
    ".......kk.......",
    ".....kkkkkk.....",
    "....kkkkkkkk....",
    "....kkWWWWkk....",
    "....kWWWWWWk....",
    "....kkWWWWkk....",
    ".....kkkkkk.....",
    "....kk.kk.kk....",
    "...kk.kWWk.kk...",
    "......kWWk......",
    "......WeeW......",
    "......kWWk......",
    ".......nn.......",
  ],
  llama: [
    "................",
    ".......dd.......",
    "......dccd......",
    ".....dccccd.....",
    "....dccccccd....",
    "....dccwcccd....",
    "....dccccwcd....",
    "....dccccccd....",
    ".....dccccd.....",
    "......dccd......",
    "......dccd......",
    ".....d.cc.d.....",
    ".....dccccd.....",
    "......ecce......",
    "......cnnc......",
    "................",
  ],
  bat: [
    "................",
    "................",
    "................",
    "m..............m",
    "mm............mm",
    "mmm..........mmm",
    ".mmm...bb...mmm.",
    ".mmmm.bbbb.mmmm.",
    "..mmmmbbbbmmmm..",
    "..mmmmbbbbmmmm..",
    "...mm.bbbb.mm...",
    "...m..bbbb..m...",
    ".....b.bb.b.....",
    "......ebbe......",
    ".......bb.......",
    "................",
  ],
  adder: [
    "........g.......",
    ".......gg.......",
    "......gdg.......",
    ".....ggg........",
    "....gdg.........",
    "....ggg.........",
    ".....gdg........",
    "......ggg.......",
    ".......gdg......",
    "........ggg.....",
    "........gdg.....",
    ".......ggg......",
    "......gdgg......",
    "......geeg......",
    "......gggg......",
    ".......tt.......",
  ],
  fox: [
    ".......ww.......",
    "......owwo......",
    "......oooo......",
    ".......oo.......",
    "......oooo......",
    ".....oooooo.....",
    ".....oooooo.....",
    ".....oowwoo.....",
    ".....oowwoo.....",
    "......oooo......",
    ".....k.oo.k.....",
    ".....kooook.....",
    "......owwo......",
    "......ewwe......",
    ".......ww.......",
    ".......kk.......",
  ],
  badger: [
    "................",
    "................",
    "......gggg......",
    ".....gggggg.....",
    "....gggggggg....",
    "....gggggggg....",
    "....gggggggg....",
    "....gggggggg....",
    "....gggggggg....",
    ".....gggggg.....",
    "....k.kwwk.k....",
    ".....kkwwkk.....",
    ".....wkwwkw.....",
    ".....wewwew.....",
    "......kwwk......",
    ".......kk.......",
  ],
  stag: [
    "................",
    ".......bb.......",
    "......blbb......",
    ".....bbbbbb.....",
    ".....bbllbb.....",
    ".....bbbbbb.....",
    ".....bbbbbb.....",
    ".....bbllbb.....",
    "......bbbb......",
    "......bbbb......",
    "..a..bbbbbb..a..",
    "..aa.bbbbbb.aa..",
    "...aa.ebbe.aa...",
    "..a.aa.bb.aa.a..",
    "......bbbb......",
    ".......nn.......",
  ],
  mammoth: [
    "................",
    "....dffffffd....",
    "...dffffffffd...",
    "..dffdffffdffd..",
    "..dffffffffffd..",
    "..dfffdfffdffd..",
    "..dffffffffffd..",
    "..dffdffffdffd..",
    "..dffffffffffd..",
    "...dffffffffd...",
    "...ddffffffdd...",
    ".t..dfeffefd..t.",
    ".t...dffffd...t.",
    "..t...dssd...t..",
    "...tt.dssd.tt...",
    "......dssd......",
  ],
  ram: [
    "................",
    "................",
    "....oooooooo....",
    "...oWWWWWWWWo...",
    "..oWWWwWWWWWWo..",
    "..oWWWWWWWwWWo..",
    "..oWWwWWWWWWWo..",
    "..oWWWWWWWWWWo..",
    "..oWWWWWwWWWWo..",
    "...oWWWWWWWWo...",
    "..hh.kffffk.hh..",
    ".h..hkffffkh..h.",
    ".h...kfeefk...h.",
    "..h..kffffk..h..",
    "......kffk......",
    "................",
  ],
  slinger: [
    "................",
    "................",
    "................",
    ".....oooooo.....",
    "....oWWWWWWo....",
    "....oWWwWWWo....",
    "....oWWWWwWo....",
    "....oWWWWWWo....",
    ".....oWWWWo.....",
    "......kffk......",
    "......feef......",
    "......kffk..s...",
    ".......kk..s....",
    "..........s.....",
    "..........r.....",
    "................",
  ],
  bull: [
    "................",
    "...kkkkkkkkkk...",
    "..kBBBBBBBBBBk..",
    "..kBBdBBBBdBBk..",
    "..kBBBBBBBBBBk..",
    "..kBBBBddBBBBk..",
    "..kBBBBBBBBBBk..",
    "..kBBBBBBBBBBk..",
    "...kBBBBBBBBk...",
    "hh..kffffffk..hh",
    ".hh.kffffffk.hh.",
    "..hhkfeffefkhh..",
    "....kffffffk....",
    "....kfnnnnfk....",
    ".....kkkkkk.....",
    "................",
  ],
  crow: [
    "................",
    "................",
    ".......kk.......",
    "......kKKk......",
    "......kKKk......",
    "..kkk.kKKk.kkk..",
    ".kKKKkkKKkkKKKk.",
    "kKKgKKKKKKKKgKKk",
    ".kKKKKKKKKKKKKk.",
    "..kkkkKKKKkkkk..",
    "......kKKk......",
    "......kKKk......",
    "......keek......",
    ".......yy.......",
    "................",
    "................",
  ],
  boar: [
    "................",
    "....kkkkkkkk....",
    "...kBBBBBBBBk...",
    "..kBBdBdBdBBBk..",
    "..kBBBBBBBBBBk..",
    "..kBBdBBBBdBBk..",
    "..kBBBBBBBBBBk..",
    "..kBBBBBBBBBBk..",
    "...kBBBBBBBBk...",
    "...ekBBBBBBke...",
    "....kffffffk....",
    "..t.kfeffefk.t..",
    "...tkffffffkt...",
    "....kfnnnnfk....",
    ".....kkkkkk.....",
    "................",
  ],
  // An orangutan's calling tree, its monkeys and its ancient tree's apes.
  tree: [
    "................",
    "...gggg..gggg...",
    "..gGGGggggGGGg..",
    ".gGGgGGggGGgGGg.",
    ".gGgggGggGgggGg.",
    "gggGGggggggGGggg",
    "gGgggGGggGGgggGg",
    "gGGgggGggGgggGGg",
    ".ggGGggggggGGgg.",
    ".gggggGggGggggg.",
    "..gggggggggggg..",
    "....ggttttgg....",
    "......tttt......",
    "......tttt......",
    ".....tttttt.....",
    "....rr.rr.rr....",
  ],
  monkey: [
    "................",
    ".......bb.......",
    "......b..b......",
    "......bbbb......",
    ".....bbbbbb.....",
    "....bbbbbbbb....",
    "...bbbbbbbbbb...",
    "..bb.bbbbbb.bb..",
    "..b..bbbbbb..b..",
    ".....bffffb.....",
    "....bffffffb....",
    "...bbfeffefbb...",
    "....bffffffb....",
    ".....ffmmff.....",
    "................",
    "................",
  ],
  ape: [
    "................",
    "....oooooooo....",
    "...oooooooooo...",
    "..ooOOOOOOOOoo..",
    "..oOOOOOOOOOOo..",
    ".oooOOOOOOOOooo.",
    "oooooOOOOOOooooo",
    "oo.oooooooooo.oo",
    "oo..oooooooo..oo",
    "oo..oooooooo..oo",
    "kk...gffffg...kk",
    ".....ffffff.....",
    ".....fekkef.....",
    ".....ffffff.....",
    "......fnnf......",
    "................",
  ],
};
const MINI_COLOURS: Record<MiniKind, Record<string, string>> = {
  tree: { g: "#3f8f3a", G: "#6cc24a", t: "#6b4a2a", r: "#4a3018" },
  monkey: { b: "#8a5a2a", f: "#d8b48a", e: "#111111", m: "#5a3a1a" },
  ape: { o: "#a0502a", O: "#c46a3a", k: "#3a1a0a", g: "#5a3020", f: "#6a4a38", e: "#e8d8a0", n: "#222222" },
  knight: { p: "#e2453c", m: "#6f7680", s: "#c8ced6", h: "#9aa2ac", e: "#1a1a1a", l: "#8a6a3a", w: "#d8dde4" },
  archer: { g: "#3f6a32", q: "#5f8a4a", f: "#d8b48a", e: "#2a1a10", b: "#8a5a2a", a: "#e8e0cc", t: "#9a9a9a" },
  golem: { r: "#4f4a44", R: "#8a847c", g: "#7fe0ff" },
  silverback: { g: "#2e2e33", s: "#a8a8b0", k: "#1a1a1e", f: "#4a4038", e: "#e8d8a0", n: "#222222" },
  rhino: { r: "#8a8f96", d: "#5a5f66", h: "#efe8d8", e: "#111111" },
  croc: { c: "#4a7a3a", d: "#2e4e22", e: "#ffd23f", t: "#f2efe0" },
  dog: { k: "#1d1a1a", W: "#f2efe8", e: "#3a2a20", n: "#0e0e0e" },
  llama: { d: "#a08a6a", c: "#efe3c8", w: "#ffffff", e: "#222222", n: "#6a5040" },
  bat: { b: "#2a2230", m: "#4a3a58", e: "#ff5a5a" },
  adder: { g: "#6a8a3a", d: "#2a3a1a", e: "#ffd23f", t: "#e2453c" },
  fox: { o: "#e2762a", w: "#f6efe2", k: "#2a1a10", e: "#1a1a1a" },
  badger: { g: "#8a8a8a", w: "#f0f0f0", k: "#1e1e1e", e: "#111111" },
  stag: { b: "#8a5a32", l: "#d8b48a", a: "#e8dcc0", e: "#111111", n: "#2a1a10" },
  mammoth: { f: "#7a4e2c", d: "#4a2e18", t: "#f2ecd6", e: "#111111", s: "#6a4024" },
  ram: { o: "#7d7466", W: "#ece6d8", w: "#d4ccbc", k: "#241d19", f: "#4a403a", e: "#ffffff", h: "#c9a466" },
  slinger: { o: "#7d7466", W: "#f6f2ea", w: "#ddd5c6", k: "#2a221d", f: "#5a4e46", e: "#ffffff", s: "#6b4a2a", r: "#9a9a9a" },
  bull: { k: "#1e120a", B: "#6b4426", d: "#553419", f: "#7a4e2c", e: "#111111", n: "#d9a08a", h: "#efe3c6" },
  crow: { k: "#0b0c10", K: "#2b2e38", g: "#465063", e: "#d9d9d9", y: "#e0a030" },
  boar: { k: "#1b120b", B: "#6a4a32", d: "#4a3222", f: "#7a5640", e: "#3a2518", n: "#d79a8a", t: "#f2ecd6" },
};

const cache = new Map<string, HTMLCanvasElement>();

/** A 16-dot picture turned to face a way (kept). */
function turned(key: string, art: string[], colours: Record<string, string>, dir: Dir, tint?: string): HTMLCanvasElement {
  const id = `${key}${dir}${tint ?? ""}`;
  const kept = cache.get(id);
  if (kept) return kept;
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext("2d")!;
  const n = art.length;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const [row, col] = dir === "down" ? [y, x] : dir === "up" ? [n - 1 - y, x] : dir === "right" ? [x, y] : [n - 1 - x, y];
      const ch = art[row][col];
      if (ch === ".") continue;
      ctx.fillStyle = colours[ch] ?? "#ff00ff";
      ctx.fillRect(x, y, 1, 1);
    }
  cache.set(id, c);
  return c;
}

/** The cheetah's and the orangutan's own pictures, from above facing down (16 dots, drawn two pixels a dot). */
const HERO_ART: Record<"cheetah" | "orangutan", string[]> = {
  cheetah: [
    "................",
    ".......kk.......",
    "......kyyk......",
    "......kssk......",
    "......kyyk......",
    ".....kkyykk.....",
    "....kysyysyk....",
    "...kkyyyyyykk...",
    "...kysyyyysyk...",
    "....kyyssyyk....",
    "...kkyyyyyykk...",
    "..kyk.kyyk.kyk..",
    "...kkyyyyyykk...",
    "....kyeyyeyk....",
    "....kwtyytwk....",
    ".....kknnkk.....",
  ],
  orangutan: [
    "................",
    "....kkkkkkkk....",
    "...kooooooook...",
    "..koOOooooOOok..",
    ".kooOooooooOook.",
    "kkooooooooooookk",
    "hokkooooooookkoh",
    "hok.kooooook.koh",
    "hok.kooooook.koh",
    "kk..kooooook..kk",
    "....kffffffk....",
    "...kffffffffk...",
    "...kfeffffefk...",
    "...kffffffffk...",
    "....kfmmmmfk....",
    ".....kkkkkk.....",
  ],
};
const HERO_COLOURS: Record<"cheetah" | "orangutan", Record<string, string>> = {
  cheetah: { k: "#2a1a08", y: "#e0a83a", s: "#3a2410", e: "#f2c14e", w: "#f4ead0", t: "#1a1008", n: "#111111" },
  orangutan: { k: "#2a1206", o: "#c4561f", O: "#e07a35", h: "#4a2a1a", f: "#8a5a3e", e: "#111111", m: "#5a2a1a" },
};

/** A 16-dot picture at two pixels a dot (32 across), turned to face a way (kept). */
function bigTurned(key: string, art: string[], colours: Record<string, string>, dir: Dir): HTMLCanvasElement {
  const id = `big${key}${dir}`;
  const kept = cache.get(id);
  if (kept) return kept;
  const small = turned(key, art, colours, dir);
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, 32, 32);
  cache.set(id, c);
  return c;
}

const facingOf = (u: { fx: number; fy: number }): Dir => (Math.abs(u.fx) > Math.abs(u.fy) ? (u.fx > 0 ? "right" : "left") : u.fy < 0 ? "up" : "down");

function fighterPicture(u: BUnit): HTMLCanvasElement {
  const dir = facingOf(u);
  if (u.kind === "cub") return turned("cub", ART.wolf, { ...COLOURS.wolf, g: "#9aa0a6", d: "#6c7279" }, dir);
  if (u.kind === "bananamonkey") return turned("bananamonkey", MINI_ART.monkey, { ...MINI_COLOURS.monkey, b: "#a8743a", m: "#e8c23a" }, dir);
  if (u.kind === "goldmonkey") return turned("goldmonkey", MINI_ART.monkey, { ...MINI_COLOURS.monkey, b: "#e8b31f", f: "#fff0b0" }, dir);
  if (u.kind === "firemonkey") return turned("firemonkey", MINI_ART.monkey, { ...MINI_COLOURS.monkey, b: "#c8341f", f: "#ffb02e" }, dir);
  // A tree stands upright whichever way.
  if (u.kind === "tree") return turned("tree", MINI_ART.tree, MINI_COLOURS.tree, "down");
  const k = (u.kind in MINI_ART ? u.kind : "ram") as MiniKind;
  return turned(k, MINI_ART[k], MINI_COLOURS[k], dir);
}

/** A health bar over something. */
function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, frac: number, colour: string) {
  ctx.fillStyle = "rgba(0,0,0,0.7)";
  ctx.fillRect(x - 1, y - 1, w + 2, 4);
  ctx.fillStyle = "#3a1414";
  ctx.fillRect(x, y, w, 2);
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, Math.max(1, Math.round(w * Math.max(0, Math.min(1, frac)))), 2);
}

function drawFighter(ctx: CanvasRenderingContext2D, b: Battle, u: BUnit, mineTeam: Side | null) {
  const [fx, fy] = placeOf(u, b.t, stepTime(b, u));
  const x = Math.round(fx * T);
  const y = Math.round(fy * T);
  const size = u.size * T;
  const wild = u.team === NEUTRAL;
  // A ring in its side's colour under it (the wild: sandy, redder once riled).
  ctx.fillStyle = wild ? (u.target >= 0 ? "rgba(255,140,40,0.45)" : "rgba(230,205,130,0.35)") : u.team === SUN ? "rgba(74,163,255,0.35)" : "rgba(255,90,74,0.35)";
  ctx.fillRect(x + 2, y + size - 4, size - 4, 3);
  const lunge = b.t - u.struckAt < 0.15 ? 2 : 0;
  ctx.drawImage(fighterPicture(u), x + (u.fx > 0 ? lunge : u.fx < 0 ? -lunge : 0), y + (u.fy > 0 ? lunge : u.fy < 0 ? -lunge : 0), size, size);
  // Great beasts by name.
  if (wild && u.size === 2) nameTag(ctx, `${u.kind === "mammoth" ? "🦣" : ""} ${u.kind === "mammoth" ? "Old Tusk" : UNITS[u.kind].name}`.trim(), x + size / 2, y - 4, "#ffd23f");
  // A fighter made stronger (a fold of theirs down): a gold mark, two for a lane whose fold fell.
  if (!wild && u.power > 1.05) {
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + 6, y - 1, 4, 2);
    if (u.power >= 1.5) ctx.fillRect(x + 7, y - 3, 2, 2);
  }
  if (b.t < u.buffUntil) {
    ctx.fillStyle = "rgba(255,210,63,0.8)";
    ctx.fillRect(x + 1, y + 1, 2, 2);
    ctx.fillRect(x + 13, y + 1, 2, 2);
  }
  if (b.t < u.stunUntil) stars(ctx, x + size / 2, y - 2, b.t);
  if (u.hp < u.maxHp || u.kind === "mammoth") bar(ctx, x + 2, y - 3, size - 4, u.hp / u.maxHp, wild ? "#e8c060" : mineTeam === null ? "#9ad06a" : u.team === mineTeam ? "#6ad06a" : "#e2533c");
}

function stars(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number) {
  ctx.fillStyle = "#ffd23f";
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + (i * Math.PI * 2) / 3;
    ctx.fillRect(Math.round(cx + Math.cos(a) * 8) - 1, Math.round(cy + Math.sin(a) * 3) - 1, 3, 3);
  }
}

// --- Heroes --------------------------------------------------------------------------------------

function nameTag(ctx: CanvasRenderingContext2D, text: string, cx: number, top: number, colour: string) {
  ctx.font = "bold 8px monospace";
  const w = Math.ceil(ctx.measureText(text).width) + 4;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.fillRect(Math.round(cx - w / 2), top - 9, w, 9);
  ctx.fillStyle = colour;
  ctx.fillText(text, Math.round(cx - w / 2) + 2, top - 2);
}

function drawSheepHero(ctx: CanvasRenderingContext2D, b: Battle, u: BUnit, x: number, y: number) {
  const h = u.hero!;
  const dir = facingOf(u);
  // Fleece, legs, face.
  ctx.fillStyle = "#2c2622";
  ctx.fillRect(x + 4, y + 12, 2, 3);
  ctx.fillRect(x + 10, y + 12, 2, 3);
  ctx.fillStyle = "#5b5348";
  ctx.fillRect(x + 2, y + 3, 12, 10);
  ctx.fillRect(x + 3, y + 2, 10, 12);
  // Thick wool shows: the more bought, the fluffier and creamier.
  const wool = h.items.wool ?? 0;
  ctx.fillStyle = wool >= 3 ? "#fffaf0" : "#f4f1ea";
  ctx.fillRect(x + 3, y + 3, 10, 10);
  ctx.fillRect(x + 4, y + 2, 8, 1);
  if (wool) {
    ctx.fillRect(x + 1, y + 5, 2, 5);
    ctx.fillRect(x + 13, y + 5, 2, 5);
  }
  ctx.fillStyle = "#ddd6c8";
  ctx.fillRect(x + 4, y + 10, 8, 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + 5, y + 4, 3, 2);
  // A thorn coat: green spikes round the fleece.
  if (h.items.coat) {
    ctx.fillStyle = "#3f8a3a";
    for (const [px, py] of [
      [3, 1],
      [11, 1],
      [0, 6],
      [15, 6],
      [2, 12],
      [13, 12],
    ])
      ctx.fillRect(x + px, y + py, 1, 2);
  }
  const [hx, hy] = dir === "left" ? [0, 5] : dir === "right" ? [11, 5] : dir === "up" ? [6, 0] : [6, 10];
  ctx.fillStyle = "#3a3330";
  ctx.fillRect(x + hx, y + hy, 5, 5);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x + hx + 1, y + hy + 1, 1, 1);
  ctx.fillRect(x + hx + 3, y + hy + 1, 1, 1);
  // A bell on a collar.
  if (h.items.bell) {
    ctx.fillStyle = "#d9a520";
    ctx.fillRect(x + hx + 1, y + hy + 4, 3, 2);
    ctx.fillStyle = "#fff2a8";
    ctx.fillRect(x + hx + 2, y + hy + 4, 1, 1);
  }
  // A sling over the shoulder.
  if (h.items.sling) {
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x + 12, y + 1, 1, 6);
    ctx.fillStyle = "#9a9a9a";
    ctx.fillRect(x + 11, y + 6, 3, 2);
  }
  // A lightning rod on its back, sparking now and then.
  if (h.items.rod) {
    ctx.fillStyle = "#8a8f96";
    ctx.fillRect(x + 7, y - 4, 2, 7);
    if (Math.floor(b.t * 6 + u.id) % 4 === 0) {
      ctx.fillStyle = "#bfe8ff";
      ctx.fillRect(x + 6, y - 6, 1, 2);
      ctx.fillRect(x + 9, y - 6, 1, 2);
    }
  }
  // Bees buzzing round a box of them.
  if (h.items.bees) {
    ctx.fillStyle = "#e0a42a";
    ctx.fillRect(x + 1, y + 1, 4, 3);
    ctx.fillStyle = "#3a2a10";
    ctx.fillRect(x + 1, y + 2, 4, 1);
    for (let i = 0; i < (h.items.bees ?? 0) + 1; i++) {
      const a = b.t * 5 + i * 2.1 + u.id;
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(Math.round(x + 8 + Math.cos(a) * 10), Math.round(y + 7 + Math.sin(a * 1.3) * 8), 2, 2);
    }
  }
}

function drawHero(ctx: CanvasRenderingContext2D, b: Battle, u: BUnit, mine: boolean, mineTeam: Team | null, name: string) {
  const h = u.hero!;
  const [fx, fy] = placeOf(u, b.t, stepTime(b, u));
  const x = Math.round(fx * T);
  const y = Math.round(fy * T);
  const size = u.size * T;
  const soaring = b.t < h.soarUntil;
  // A ring in its side's colour (gold for yours).
  ctx.strokeStyle = mine ? "#ffd23f" : TEAM_COLOUR[u.team as Team];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x + size / 2, y + size - 3, size / 2 - 1, size / 5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Going home: a ring of light closing in.
  if (h.recallAt > b.t) {
    const k = 1 - (h.recallAt - b.t) / 3;
    ctx.strokeStyle = "rgba(160,220,255,0.9)";
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * (1.2 - k * 0.7), 0, Math.PI * 2);
    ctx.stroke();
  }
  // Sprinting: speed lines.
  if (b.t < h.speed.until) {
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    for (let i = 0; i < 3; i++) ctx.fillRect(x - Math.sign(u.fx) * 7 + (u.fx ? 0 : 4 + i * (size / 3)), y + 4 + i * (size / 3) - Math.sign(u.fy) * 7 + (u.fy ? 0 : 0), u.fx ? 6 : 1, u.fx ? 1 : 6);
  }
  // Roared: a stony glow; howled: a gold one.
  if (b.t < h.power.until) {
    ctx.strokeStyle = "rgba(255,120,40,0.8)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x - 2.5, y - 2.5, size + 5, size + 5);
  }
  if (b.t < h.guard.until) {
    ctx.fillStyle = "rgba(200,200,210,0.35)";
    ctx.fillRect(x - 2, y - 2, size + 4, size + 4);
  }
  // A tortoise shell: brown plates with green edges round it.
  const shell = b.t < h.shellUntil;
  if (shell) {
    ctx.fillStyle = "rgba(90,120,50,0.55)";
    ctx.fillRect(x - 3, y - 3, size + 6, size + 6);
  }
  const hidden = b.t < h.vanishUntil;
  if (hidden) ctx.globalAlpha = 0.4;
  // Wrapped in vines (slowed): green loops round it.
  if (b.t < u.slowUntil) {
    ctx.strokeStyle = "rgba(76,160,60,0.9)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(x + size / 2, y + 8 + i * (size / 3), size / 2 + 1, 3, 0.2 * (i - 1), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (b.t < u.buffUntil) {
    ctx.strokeStyle = "rgba(255,210,63,0.75)";
    ctx.strokeRect(x - 1.5, y - 1.5, size + 3, size + 3);
  }
  if (u.kind === "sheep") drawSheepHero(ctx, b, u, x, y);
  else if (u.kind === "cheetah" || u.kind === "orangutan") {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(x + 6, y + 6, 22, 22);
    // An orangutan swinging over something: lifted a little, on a vine.
    const over = u.kind === "orangutan" && (b.bAt[u.y * b.w + u.x] >= 0 || b.ground[u.y * b.w + u.x] === GROUND.obstacle);
    if (over) {
      ctx.strokeStyle = "#3f8f3a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + size / 2, y - 14);
      ctx.lineTo(x + size / 2, y + 4);
      ctx.stroke();
    }
    ctx.drawImage(bigTurned(u.kind, HERO_ART[u.kind], HERO_COLOURS[u.kind], facingOf(u)), x, y - (over ? 4 : 0));
    if (b.t < h.maulUntil) {
      ctx.fillStyle = "#ffb02e";
      ctx.fillRect(x + size - 6, y + 2, 4, 4);
    }
  } else {
    const kind = u.kind as HunterKind;
    const beat = kind === "dragon" ? Math.floor(b.t * 5 + u.id) % 2 : 0;
    if (kind === "dragon") ctx.drawImage(sprite(kind, facingOf(u), false, beat, true), x + 4, y + 6);
    else {
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(x + 6, y + 6, 22, 22);
    }
    ctx.globalAlpha = soaring ? 0.6 : 1;
    ctx.drawImage(sprite(kind, facingOf(u), false, beat), x, y - (kind === "dragon" ? (soaring ? 8 : 3) : 0));
    ctx.globalAlpha = 1;
    if (b.t < h.maulUntil) {
      ctx.fillStyle = "#ffb02e";
      ctx.fillRect(x + size - 6, y + 2, 4, 4);
    }
  }
  if (shell) {
    ctx.fillStyle = "#7a5a2a";
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) ctx.fillRect(x + 1 + i * (size / 3), y + 1 + j * (size / 3), size / 3 - 2, size / 3 - 2);
    ctx.strokeStyle = "#3f6a2a";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 1.5, y - 1.5, size + 3, size + 3);
  }
  ctx.globalAlpha = 1;
  if (b.t < u.stunUntil) stars(ctx, x + size / 2, y - 2, b.t);
  // Name and health.
  const colour = mine ? "#ffd23f" : mineTeam === null || u.team === mineTeam ? "#bfe6ff" : "#ffb3a3";
  bar(ctx, x + size / 2 - 11, y - 5, 22, u.hp / u.maxHp, mine ? "#ffd23f" : mineTeam === null || u.team === mineTeam ? "#6ad06a" : "#e2533c");
  if (!mine) nameTag(ctx, u.kind === "sheep" ? name : `${name} ${h.level}`, x + size / 2, y - 6, colour);
  else {
    // A marker over yours.
    ctx.fillStyle = "#1a1408";
    ctx.fillRect(x + size / 2 - 5, y - 15, 11, 2);
    ctx.fillRect(x + size / 2 - 3, y - 13, 7, 2);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(x + size / 2 - 4, y - 15, 9, 1);
    ctx.fillRect(x + size / 2 - 2, y - 13, 5, 1);
    ctx.fillRect(x + size / 2, y - 12, 1, 1);
  }
}

// --- Buildings -----------------------------------------------------------------------------------

/** A castle (or shrine) out on the map: grey and flying no flag till someone takes it. */
function drawCastle(ctx: CanvasRenderingContext2D, b: Battle, s: BBuilding, mineTeam: Team | null) {
  const x = s.x * T;
  const y = s.y * T;
  const size = s.size * T;
  const kind = s.kind as CastleKind;
  const def = CASTLES[kind];
  const flag = s.team === NEUTRAL ? "#e8e8e8" : TEAM_COLOUR[s.team as Team];
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(x + 3, y + size - 4, size - 2, 6);
  if (isSwitch(kind)) {
    drawObjective(ctx, b, s, x, y, size);
  } else if (kind === "shrine") {
    // A torii gate over a glowing stone.
    ctx.fillStyle = "#6a6058";
    ctx.fillRect(x + 6, y + 14, size - 12, size - 18);
    ctx.fillStyle = "#c8342a";
    ctx.fillRect(x + 6, y + 6, size - 12, 4);
    ctx.fillRect(x + 4, y + 4, size - 8, 3);
    ctx.fillRect(x + 10, y + 7, 4, size - 10);
    ctx.fillRect(x + size - 14, y + 7, 4, size - 10);
    ctx.fillRect(x + 8, y + 13, size - 16, 3);
    const glow = 0.5 + 0.3 * Math.sin(b.t * 3);
    ctx.fillStyle = s.team === NEUTRAL ? `rgba(255,240,200,${glow})` : `${flag}`;
    ctx.globalAlpha = s.team === NEUTRAL ? 1 : glow;
    ctx.fillRect(x + size / 2 - 5, y + size / 2, 10, 10);
    ctx.globalAlpha = 1;
  } else {
    // Walls, four turrets, a gate.
    ctx.fillStyle = "#6f6a63";
    ctx.fillRect(x + 3, y + 8, size - 6, size - 10);
    ctx.fillStyle = "#8f8a82";
    ctx.fillRect(x + 5, y + 10, size - 10, size - 14);
    ctx.fillStyle = "#5a554e";
    for (const [tx, ty] of [
      [0, 4],
      [size - 11, 4],
      [0, size - 13],
      [size - 11, size - 13],
    ]) {
      ctx.fillRect(x + tx, y + ty, 11, 13);
      ctx.fillStyle = "#7a756e";
      ctx.fillRect(x + tx + 1, y + ty, 3, 3);
      ctx.fillRect(x + tx + 7, y + ty, 3, 3);
      ctx.fillStyle = "#5a554e";
    }
    ctx.fillStyle = "#2a2520";
    ctx.fillRect(x + size / 2 - 5, y + size - 14, 10, 12);
    // What it is.
    if (kind === "keep") {
      ctx.fillStyle = "#c8ced6";
      ctx.fillRect(x + size / 2 - 6, y + 16, 12, 10);
      ctx.fillRect(x + size / 2 - 4, y + 26, 8, 3);
      ctx.fillStyle = "#e2453c";
      ctx.fillRect(x + size / 2 - 1, y + 17, 2, 10);
    } else if (kind === "range") {
      for (const [r, c] of [
        [7, "#f2efe8"],
        [5, "#e2453c"],
        [3, "#f2efe8"],
        [1, "#e2453c"],
      ] as const) {
        ctx.fillStyle = c;
        ctx.fillRect(x + size / 2 - r, y + 22 - r, r * 2, r * 2);
      }
    } else {
      ctx.fillStyle = "#3a3632";
      ctx.fillRect(x + size / 2 - 8, y + 18, 16, 5);
      ctx.fillRect(x + size / 2 - 4, y + 23, 8, 5);
      ctx.fillStyle = `rgba(255,140,40,${0.5 + 0.4 * Math.sin(b.t * 5)})`;
      ctx.fillRect(x + size / 2 - 6, y + 15, 12, 3);
    }
  }
  // Its flag.
  ctx.fillStyle = "#2a1a0a";
  ctx.fillRect(x + size - 8, y - 10, 2, 16);
  ctx.fillStyle = flag;
  ctx.fillRect(x + size - 6, y - 10, 9, 6);
  if (s.hp < s.maxHp) bar(ctx, x + 2, y - 4, size - 4, s.hp / s.maxHp, s.team === NEUTRAL ? "#e8e8e8" : mineTeam !== null && s.team === mineTeam ? "#6ad06a" : "#e2533c");
  // Just taken: a golden ring round it, and how long till it can be attacked again.
  const locked = s.lockedUntil - b.t;
  if (locked > 0) {
    ctx.strokeStyle = `rgba(255,210,63,${0.55 + 0.3 * Math.sin(b.t * 4)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(x - 3, y - 3, size + 6, size + 6);
    ctx.setLineDash([]);
  }
  nameTag(ctx, locked > 0 ? `🔒 ${Math.ceil(locked)}s ${def.emoji} ${def.name}` : `${def.emoji} ${def.name}`, x + size / 2, y - 6, s.team === NEUTRAL ? "#ffffff" : flag);
  if (b.t - s.struckAt < 0.12) {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x, y, size, size);
  }
}

/** Rainbow Road's stripes, red to violet. */
const RAINBOW = ["#e8453c", "#f08a2c", "#f2cf3c", "#5cbf4a", "#3f8fe0", "#5a55c8", "#9a4fc4"];

/** An objective: a prism, the dragon's gong, the summit beacon, a crystal heart or a drawbridge winch, on a stone base (glowing in its holder's colour). */
function drawObjective(ctx: CanvasRenderingContext2D, b: Battle, s: BBuilding, x: number, y: number, size: number) {
  const held = s.team === NEUTRAL ? null : TEAM_COLOUR[s.team as Team];
  const glow = 0.55 + 0.35 * Math.sin(b.t * 3 + s.id);
  const cx = x + size / 2;
  // The base: a round stone platform.
  ctx.fillStyle = "#57524c";
  ctx.fillRect(x + 4, y + size - 14, size - 8, 10);
  ctx.fillStyle = "#7d776f";
  ctx.fillRect(x + 6, y + size - 16, size - 12, 6);
  if (held) {
    ctx.globalAlpha = glow * 0.6;
    ctx.fillStyle = held;
    ctx.fillRect(x + 2, y + size - 6, size - 4, 3);
    ctx.globalAlpha = 1;
  }
  const kind = s.kind as CastleKind;
  if (kind === "prism") {
    // A tall crystal, rainbow light inside.
    for (let i = 0; i < 18; i++) {
      const wd = Math.max(2, Math.round((18 - i) * 0.9));
      ctx.fillStyle = i % 3 === 0 ? "#ffffff" : "#d8e6ff";
      ctx.fillRect(cx - wd / 2, y + 12 + i, wd, 1);
    }
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = RAINBOW[(i + Math.floor(b.t * 4)) % RAINBOW.length];
      ctx.fillRect(cx - 2, y + 16 + i * 2, 4, 2);
    }
  } else if (kind === "gong") {
    // A bronze gong hung in a dark frame.
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(x + 7, y + 6, 3, size - 18);
    ctx.fillRect(x + size - 10, y + 6, 3, size - 18);
    ctx.fillRect(x + 5, y + 5, size - 10, 3);
    ctx.fillStyle = "#b8862b";
    ctx.beginPath();
    ctx.arc(cx, y + 20, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8b84a";
    ctx.beginPath();
    ctx.arc(cx - 2, y + 18, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(226,83,29,${glow})`;
    ctx.fillRect(cx - 1, y + 19, 2, 2);
  } else if (kind === "beacon") {
    // A stone brazier, burning in its holder's colour (orange while no one holds it).
    ctx.fillStyle = "#6f6a63";
    ctx.fillRect(cx - 8, y + 20, 16, 8);
    ctx.fillStyle = "#4a4640";
    ctx.fillRect(cx - 10, y + 18, 20, 3);
    const flame = held ?? "#ff8a2a";
    for (let i = 0; i < 5; i++) {
      const hgt = 6 + ((i * 7 + Math.floor(b.t * 10)) % 6);
      ctx.fillStyle = i % 2 ? "#ffd166" : flame;
      ctx.fillRect(cx - 7 + i * 3, y + 18 - hgt, 3, hgt);
    }
  } else if (kind === "heart") {
    // A great crystal, pulsing.
    const c = held ?? "#7ff0e0";
    ctx.fillStyle = "#c48cff";
    for (let i = 0; i < 9; i++) ctx.fillRect(cx - i, y + 10 + i, i * 2, 1);
    for (let i = 0; i < 11; i++) ctx.fillRect(cx - (10 - i), y + 19 + i, (10 - i) * 2, 1);
    ctx.globalAlpha = glow;
    ctx.fillStyle = c;
    ctx.fillRect(cx - 3, y + 15, 6, 10);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(cx - 4, y + 14, 2, 2);
  } else {
    // A wooden winch wheel with its chain.
    ctx.fillStyle = "#5a3a1b";
    ctx.fillRect(cx - 12, y + 26, 24, 3);
    const turn = b.t * (s.team === NEUTRAL ? 0.3 : 2);
    ctx.strokeStyle = "#8a5a2b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, y + 18, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * 9, y + 18 - Math.sin(a) * 9);
      ctx.lineTo(cx + Math.cos(a) * 9, y + 18 + Math.sin(a) * 9);
      ctx.stroke();
    }
    ctx.fillStyle = "#a8a8a8";
    for (let i = 0; i < 4; i++) ctx.fillRect(cx + 10, y + 12 + i * 4, 2, 3);
  }
}

/** Each battle's gate tiles (found once). */
const gateTiles = new WeakMap<Battle, number[]>();

/**
 * An objective's gates: faint dots where they'd be while no one holds it;
 * once someone does, rainbow bridges, cooled lava, stone stairs, crystal
 * tunnels or drawbridges, edged in the holder's colour (only they can walk
 * them).
 */
function drawGates(ctx: CanvasRenderingContext2D, b: Battle, seen: (x: number, y: number, pad?: number) => boolean) {
  let tiles = gateTiles.get(b);
  if (!tiles) {
    tiles = [];
    for (let k = 0; k < b.gate.length; k++) if (b.gate[k] >= 0) tiles.push(k);
    gateTiles.set(b, tiles);
  }
  const look = BATTLE_MAPS[b.map].gateLook ?? "planks";
  const isGate = (x: number, y: number, sw: number) => x >= 0 && y >= 0 && x < b.w && y < b.h && b.gate[y * b.w + x] === sw;
  for (const k of tiles) {
    const x = k % b.w;
    const y = (k - x) / b.w;
    if (!seen(x, y, 1)) continue;
    const sw = b.gate[k];
    const owner = b.gateOwner[sw];
    const px = x * T;
    const py = y * T;
    if (owner < 0) {
      // Shut: a faint trail of dots where it will be.
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(px + 6, py + 6, 4, 4);
      }
      continue;
    }
    const team = TEAM_COLOUR[owner as Team];
    if (look === "rainbow") {
      ctx.fillStyle = RAINBOW[(((Math.floor((x - y) / 2) % 7) + 7) % 7) as number];
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = "rgba(255,255,255,0.25)";
      if ((x + y) % 2) ctx.fillRect(px, py, T, 2);
    } else if (look === "crust") {
      ctx.fillStyle = (x + y) % 2 ? "#3d3536" : "#433a3b";
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = `rgba(245,154,35,${0.35 + 0.25 * Math.sin(b.t * 2 + k)})`;
      ctx.fillRect(px + ((k * 7) % 11) + 1, py + ((k * 3) % 9) + 3, 4, 1);
      ctx.fillRect(px + ((k * 5) % 9) + 3, py + ((k * 11) % 10) + 2, 1, 4);
    } else if (look === "stairs") {
      ctx.fillStyle = "#a7afb6";
      ctx.fillRect(px, py, T, T);
      ctx.fillStyle = "#7b848c";
      for (let i = 3; i < T; i += 5) ctx.fillRect(px, py + i, T, 2);
      ctx.fillStyle = "#d6dce1";
      for (let i = 1; i < T; i += 5) ctx.fillRect(px, py + i, T, 1);
    } else if (look === "tunnel") {
      ctx.fillStyle = (x + y) % 2 ? "#2a2436" : "#2e2840";
      ctx.fillRect(px, py, T, T);
      if (k % 5 === 0) {
        ctx.fillStyle = team;
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(b.t * 3 + k);
        ctx.fillRect(px + ((k * 7) % 10) + 2, py + ((k * 3) % 10) + 2, 3, 3);
        ctx.globalAlpha = 1;
      }
    } else {
      // Planks across the water.
      ctx.fillStyle = "#6e4a2a";
      ctx.fillRect(px, py + 1, T, T - 2);
      ctx.fillStyle = "#a8774a";
      for (let i = 0; i < 4; i++) ctx.fillRect(px + i * 4 + 1, py + 2, 3, T - 4);
    }
    // Edged in the holder's colour where the gate meets anything else.
    ctx.fillStyle = team;
    ctx.globalAlpha = 0.85;
    if (!isGate(x, y - 1, sw)) ctx.fillRect(px, py, T, 2);
    if (!isGate(x, y + 1, sw)) ctx.fillRect(px, py + T - 2, T, 2);
    if (!isGate(x - 1, y, sw)) ctx.fillRect(px, py, 2, T);
    if (!isGate(x + 1, y, sw)) ctx.fillRect(px + T - 2, py, 2, T);
    ctx.globalAlpha = 0.16;
    ctx.fillRect(px, py, T, T);
    ctx.globalAlpha = 1;
  }
}

function drawStruct(ctx: CanvasRenderingContext2D, b: Battle, s: BBuilding, mineTeam: Team | null) {
  if (s.tier === TIER.castle) {
    drawCastle(ctx, b, s, mineTeam);
    return;
  }
  const x = s.x * T;
  const y = s.y * T;
  const size = s.size * T;
  if (s.dead) {
    // Rubble.
    ctx.fillStyle = "#6f6a63";
    for (let i = 0; i < s.size * 4; i++) ctx.fillRect(x + ((i * 37) % (size - 6)) + 2, y + ((i * 53) % (size - 6)) + 2, 5, 4);
    ctx.fillStyle = "#4a4640";
    for (let i = 0; i < s.size * 2; i++) ctx.fillRect(x + ((i * 29 + 7) % (size - 6)) + 3, y + ((i * 41 + 5) % (size - 6)) + 3, 3, 3);
    return;
  }
  const hit = b.t - s.struckAt < 0.12 ? 1 : 0;
  const flock = s.team === SUN;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(x + 3, y + 5, size - 2, size - 3);
  if (s.kind === "tower") {
    if (flock) {
      // A stone watchtower with a red roof and a blue flag.
      ctx.fillStyle = "#8b8f96";
      ctx.fillRect(x + 6, y + 12, 20, 19);
      ctx.fillStyle = "#a9adb3";
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) ctx.fillRect(x + 7 + c * 7 + (r % 2) * 3, y + 13 + r * 5, 5, 3);
      ctx.fillStyle = "#5a3a1b";
      ctx.fillRect(x + 4, y + 9, 24, 4);
      ctx.fillStyle = "#b8322b";
      ctx.fillRect(x + 6, y + 3, 20, 7);
      ctx.fillRect(x + 10, y, 12, 4);
      ctx.fillStyle = "#e0544a";
      ctx.fillRect(x + 8, y + 4, 16, 2);
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(x + 14, y + 23, 4, 8);
      ctx.fillStyle = "#4a2a14";
      ctx.fillRect(x + 25, y - 7, 1, 10);
      ctx.fillStyle = TEAM_COLOUR[0];
      ctx.fillRect(x + 26, y - 7, 5, 4);
    } else {
      // A howling rock: a dark spire with glowing eyes and bones.
      ctx.fillStyle = "#2c2730";
      ctx.fillRect(x + 7, y + 8, 18, 23);
      ctx.fillRect(x + 10, y + 3, 12, 6);
      ctx.fillRect(x + 13, y - 2, 6, 6);
      ctx.fillStyle = "#4a4250";
      ctx.fillRect(x + 9, y + 10, 4, 18);
      ctx.fillRect(x + 12, y + 4, 3, 5);
      ctx.fillStyle = hit ? "#ffffff" : "#ff4a3a";
      ctx.fillRect(x + 11, y + 12, 3, 2);
      ctx.fillRect(x + 18, y + 12, 3, 2);
      ctx.fillStyle = "#e8e0cc";
      ctx.fillRect(x + 4, y + 28, 8, 2);
      ctx.fillRect(x + 20, y + 27, 9, 2);
      ctx.fillRect(x + 3, y + 27, 2, 4);
      ctx.fillRect(x + 28, y + 26, 2, 4);
    }
  } else if (s.kind === "pen") {
    if (flock) {
      // A sheep fold: a fence round hay and a little hut.
      ctx.fillStyle = "#7fb35a";
      ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
      ctx.fillStyle = "#e2c66a";
      ctx.fillRect(x + 6, y + 26, 10, 8);
      ctx.fillStyle = "#b8322b";
      ctx.fillRect(x + 22, y + 6, 20, 8);
      ctx.fillStyle = "#c79a5a";
      ctx.fillRect(x + 24, y + 14, 16, 12);
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(x + 30, y + 18, 5, 8);
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(x, y + 1, size, 2);
      ctx.fillRect(x, y + size - 3, size, 2);
      ctx.fillRect(x + 1, y, 2, size);
      ctx.fillRect(x + size - 3, y, 2, size);
      ctx.fillStyle = "#5a3a1b";
      for (let i = 0; i <= 3; i++) {
        ctx.fillRect(x + i * 15, y - 1, 3, 6);
        ctx.fillRect(x + i * 15, y + size - 5, 3, 6);
      }
    } else {
      // A burrow: a mound of earth round a dark hole.
      ctx.fillStyle = "#5a4430";
      ctx.beginPath();
      ctx.ellipse(x + size / 2, y + size / 2 + 2, size / 2 - 1, size / 2 - 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#735a40";
      ctx.beginPath();
      ctx.ellipse(x + size / 2 - 3, y + size / 2 - 2, size / 2 - 8, size / 2 - 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#120c08";
      ctx.beginPath();
      ctx.ellipse(x + size / 2, y + size / 2 + 4, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e8e0cc";
      ctx.fillRect(x + 8, y + 36, 8, 2);
      ctx.fillRect(x + 32, y + 10, 2, 7);
    }
  } else if (s.kind === "core") {
    if (flock) {
      // The Great Barn.
      ctx.fillStyle = "#9a2a22";
      ctx.fillRect(x + 4, y + 18, size - 8, size - 20);
      ctx.fillStyle = "#6e1c16";
      ctx.fillRect(x + 2, y + 10, size - 4, 10);
      ctx.fillRect(x + 10, y + 3, size - 20, 9);
      ctx.fillStyle = "#c9433a";
      ctx.fillRect(x + 12, y + 5, size - 24, 3);
      ctx.fillStyle = "#f4efe4";
      ctx.fillRect(x + 22, y + 32, 20, 30);
      ctx.fillStyle = "#9a2a22";
      ctx.fillRect(x + 24, y + 34, 16, 26);
      ctx.fillStyle = "#f4efe4";
      for (let i = 0; i < 26; i++) {
        ctx.fillRect(x + 24 + Math.round((i * 16) / 26), y + 34 + i, 2, 1);
        ctx.fillRect(x + 38 - Math.round((i * 16) / 26), y + 34 + i, 2, 1);
      }
      ctx.fillRect(x + 28, y + 20, 8, 7);
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(x + 30, y + 22, 4, 4);
      ctx.fillStyle = TEAM_COLOUR[0];
      ctx.fillRect(x + size - 10, y - 4, 7, 5);
      ctx.fillStyle = "#4a2a14";
      ctx.fillRect(x + size - 11, y - 4, 1, 12);
    } else {
      // The Great Den: a cave mouth ringed with fangs, a skull on top.
      ctx.fillStyle = "#3b3236";
      ctx.beginPath();
      ctx.ellipse(x + size / 2, y + size / 2 + 4, size / 2 - 1, size / 2 - 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#57494f";
      ctx.fillRect(x + 8, y + 14, 18, 6);
      ctx.fillRect(x + 36, y + 18, 16, 5);
      ctx.fillStyle = "#0e0809";
      ctx.beginPath();
      ctx.ellipse(x + size / 2, y + size / 2 + 12, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#efe6d0";
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(x + 18 + i * 5, y + 31, 3, 5);
        ctx.fillRect(x + 19 + i * 5, y + 54, 3, 4);
      }
      ctx.fillStyle = "#efe6d0";
      ctx.fillRect(x + 25, y + 2, 14, 10);
      ctx.fillStyle = "#0e0809";
      ctx.fillRect(x + 28, y + 5, 3, 3);
      ctx.fillRect(x + 34, y + 5, 3, 3);
      ctx.fillStyle = hit ? "#ffffff" : "#ff4a3a";
      ctx.fillRect(x + 29, y + 6, 1, 1);
      ctx.fillRect(x + 35, y + 6, 1, 1);
    }
  }
  // Health, and a shield while it can't be hurt yet.
  const mine = mineTeam === null ? true : s.team === mineTeam;
  if (s.hp < s.maxHp) bar(ctx, x + 2, y - 6, size - 4, s.hp / s.maxHp, mine ? "#6ad06a" : "#e2533c");
  if (!vulnerable(b, s)) {
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(x + size - 9, y + size - 10, 9, 10);
    ctx.fillStyle = "#c9d3df";
    ctx.fillRect(x + size - 8, y + size - 9, 7, 5);
    ctx.fillRect(x + size - 7, y + size - 4, 5, 2);
    ctx.fillRect(x + size - 6, y + size - 2, 3, 1);
  }
  if (hit) {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(x, y, size, size);
  }
}

/** A sheep's building, a tile across. */
function drawBuilt(ctx: CanvasRenderingContext2D, b: Battle, s: BBuilding, mine: boolean, mineTeam: Team | null) {
  const x = s.x * T;
  const y = s.y * T;
  switch (s.kind as BuildId) {
    case "hay":
      ctx.fillStyle = "#b8902e";
      ctx.fillRect(x + 1, y + 3, 14, 11);
      ctx.fillStyle = "#e2c25a";
      ctx.fillRect(x + 2, y + 4, 12, 8);
      ctx.fillStyle = "#f2dc8a";
      ctx.fillRect(x + 3, y + 5, 4, 1);
      ctx.fillRect(x + 8, y + 9, 5, 1);
      ctx.fillStyle = "#8a6a20";
      ctx.fillRect(x + 5, y + 3, 1, 11);
      ctx.fillRect(x + 10, y + 3, 1, 11);
      break;
    case "stone":
      ctx.fillStyle = "#5f6368";
      ctx.fillRect(x + 1, y + 2, 14, 13);
      ctx.fillStyle = "#9aa0a6";
      ctx.fillRect(x + 2, y + 3, 5, 4);
      ctx.fillRect(x + 8, y + 3, 6, 4);
      ctx.fillRect(x + 2, y + 8, 7, 3);
      ctx.fillRect(x + 10, y + 8, 4, 3);
      ctx.fillRect(x + 3, y + 12, 10, 2);
      break;
    case "bramble":
      ctx.fillStyle = "#2f6a2a";
      ctx.fillRect(x + 1, y + 3, 14, 11);
      ctx.fillRect(x + 4, y + 1, 8, 14);
      ctx.fillStyle = "#4a9a3a";
      ctx.fillRect(x + 3, y + 4, 4, 3);
      ctx.fillRect(x + 9, y + 7, 4, 3);
      ctx.fillStyle = "#e8e0cc";
      for (const [px, py] of [
        [0, 6],
        [15, 8],
        [6, 0],
        [9, 15],
      ])
        ctx.fillRect(x + px, y + py, 1, 1);
      ctx.fillStyle = "#9a2a5a";
      ctx.fillRect(x + 6, y + 9, 2, 2);
      ctx.fillRect(x + 11, y + 4, 2, 2);
      break;
    case "slingtower":
      ctx.fillStyle = "#6b4a2a";
      ctx.fillRect(x + 3, y + 6, 10, 10);
      ctx.fillStyle = "#8a6438";
      ctx.fillRect(x + 4, y + 7, 8, 3);
      ctx.fillStyle = "#3a2a1a";
      ctx.fillRect(x + 7, y + 11, 2, 5);
      ctx.fillStyle = "#a07a4a";
      ctx.fillRect(x + 2, y + 4, 12, 3);
      ctx.fillStyle = "#5a3a1b";
      ctx.fillRect(x + 7, y, 2, 5);
      ctx.fillStyle = "#9a9a9a";
      ctx.fillRect(x + 9, y - 1, 3, 2);
      break;
    case "vine": {
      // A stake wound with vine and leaves.
      ctx.fillStyle = "#5a3a1b";
      ctx.fillRect(x + 6, y + 3, 4, 12);
      ctx.fillStyle = "#3f8f3a";
      for (let i = 0; i < 5; i++) ctx.fillRect(x + (i % 2 ? 5 : 8), y + 3 + i * 2, 3, 2);
      ctx.fillStyle = "#6cc24a";
      ctx.fillRect(x + 3, y + 1, 4, 3);
      ctx.fillRect(x + 9, y + 2, 4, 3);
      ctx.fillStyle = s.team === SUN ? TEAM_COLOUR[SUN] : TEAM_COLOUR[MOON];
      ctx.fillRect(x + 7, y + 14, 2, 2);
      break;
    }
    case "oasis": {
      // A pool under a palm, gold glinting in it.
      ctx.fillStyle = "#c9b27a";
      ctx.fillRect(x, y + 6, 16, 10);
      ctx.fillStyle = "#3f8fd8";
      ctx.fillRect(x + 2, y + 8, 12, 6);
      ctx.fillStyle = "#9fd3ff";
      ctx.fillRect(x + 4, y + 9, 4, 1);
      ctx.fillStyle = Math.floor(b.t * 3 + s.id) % 2 ? "#ffd23f" : "#e8b31f";
      ctx.fillRect(x + 9, y + 11, 2, 2);
      ctx.fillStyle = "#7a5a2a";
      ctx.fillRect(x + 12, y - 2, 2, 10);
      ctx.fillStyle = "#3f8f3a";
      ctx.fillRect(x + 8, y - 4, 10, 2);
      ctx.fillRect(x + 10, y - 6, 6, 2);
      ctx.fillStyle = "#6cc24a";
      ctx.fillRect(x + 7, y - 2, 3, 2);
      ctx.fillRect(x + 15, y - 2, 3, 2);
      break;
    }
    case "post": {
      ctx.fillStyle = "#4a3a2a";
      ctx.fillRect(x + 6, y + 3, 4, 12);
      ctx.fillStyle = "#6a5440";
      ctx.fillRect(x + 7, y + 3, 1, 12);
      ctx.fillStyle = "#c9d3df";
      ctx.fillRect(x + 4, y + 1, 8, 3);
      ctx.fillStyle = "#e8b31f";
      ctx.fillRect(x + 5, y + 6, 6, 1);
      ctx.fillRect(x + 5, y + 10, 6, 1);
      if (Math.floor(b.t * 6 + s.id) % 7 === 0) {
        ctx.fillStyle = "#bfe8ff";
        ctx.fillRect(x + 3, y, 1, 2);
        ctx.fillRect(x + 12, y + 1, 1, 2);
      }
      break;
    }
    case "icetower":
      ctx.fillStyle = "#5a6a7a";
      ctx.fillRect(x + 3, y + 8, 10, 8);
      ctx.fillStyle = "#9fd8f0";
      ctx.fillRect(x + 4, y + 2, 8, 8);
      ctx.fillRect(x + 6, y, 4, 2);
      ctx.fillStyle = "#e6f7ff";
      ctx.fillRect(x + 5, y + 3, 2, 4);
      ctx.fillRect(x + 9, y + 5, 2, 2);
      ctx.fillStyle = "#3a8ab8";
      ctx.fillRect(x + 7, y + 11, 2, 5);
      if (Math.floor(b.t * 3 + s.id) % 5 === 0) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x + 2, y + 1, 1, 1);
        ctx.fillRect(x + 13, y + 3, 1, 1);
      }
      break;
    case "wizard":
      ctx.fillStyle = "#4a3a6a";
      ctx.fillRect(x + 3, y + 7, 10, 9);
      ctx.fillStyle = "#6a5a9a";
      ctx.fillRect(x + 4, y + 8, 8, 2);
      ctx.fillStyle = "#2a1a3a";
      ctx.fillRect(x + 7, y + 11, 2, 5);
      ctx.fillStyle = "#3a2a7a";
      ctx.fillRect(x + 2, y + 5, 12, 2);
      ctx.fillRect(x + 4, y + 3, 8, 2);
      ctx.fillRect(x + 6, y + 1, 4, 2);
      ctx.fillRect(x + 7, y - 1, 2, 2);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(x + 7, y + 3, 1, 1);
      ctx.fillRect(x + 10, y + 5, 1, 1);
      ctx.fillStyle = b.t - s.struckAt < 0.25 || Math.floor(b.t * 4 + s.id) % 6 === 0 ? "#e8b0ff" : "#b070ff";
      ctx.fillRect(x + 12, y - 2, 3, 3);
      break;
    case "zapper":
      ctx.fillStyle = "#5a5f66";
      ctx.fillRect(x + 6, y + 4, 4, 12);
      ctx.fillStyle = "#b87333";
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 4, y + 5 + i * 3, 8, 1);
      ctx.fillStyle = "#c9d3df";
      ctx.fillRect(x + 5, y, 6, 4);
      if (Math.floor(b.t * 8 + s.id) % 5 === 0 || b.t - s.struckAt < 0.2) {
        ctx.fillStyle = "#bfe8ff";
        ctx.fillRect(x + 3, y - 2, 2, 2);
        ctx.fillRect(x + 11, y - 1, 2, 2);
      }
      break;
    // Each level of mine its own shape and colour: a brown mine with gold, a grey hill with a diamond,
    // purple crystal spires, a golden temple with a crown.
    case "goldmine":
      ctx.fillStyle = "#7a5a3a";
      ctx.fillRect(x + 1, y + 5, 14, 10);
      ctx.fillRect(x + 3, y + 3, 10, 2);
      ctx.fillStyle = "#5a4028";
      ctx.fillRect(x + 1, y + 13, 14, 2);
      ctx.fillStyle = "#1a120a";
      ctx.fillRect(x + 5, y + 8, 6, 7);
      ctx.fillStyle = "#a07440";
      ctx.fillRect(x + 4, y + 7, 1, 8);
      ctx.fillRect(x + 11, y + 7, 1, 8);
      ctx.fillRect(x + 4, y + 7, 8, 1);
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(x + 2, y + 6, 2, 2);
      ctx.fillRect(x + 12, y + 5, 2, 2);
      ctx.fillRect(x + 6, y + 12, 4, 2);
      ctx.fillStyle = "#fff3a0";
      ctx.fillRect(x + 12, y + 5, 1, 1);
      ctx.fillRect(x + 7, y + 12, 1, 1);
      break;
    case "gemmine":
      ctx.fillStyle = "#7c828a";
      ctx.fillRect(x + 1, y + 7, 14, 8);
      ctx.fillRect(x + 3, y + 5, 10, 2);
      ctx.fillStyle = "#565b62";
      ctx.fillRect(x + 1, y + 13, 14, 2);
      ctx.fillStyle = "#14171b";
      ctx.fillRect(x + 6, y + 10, 4, 5);
      // A big diamond on top.
      ctx.fillStyle = "#2a9ac0";
      ctx.fillRect(x + 4, y + 1, 8, 2);
      ctx.fillRect(x + 5, y + 3, 6, 1);
      ctx.fillRect(x + 6, y + 4, 4, 1);
      ctx.fillRect(x + 7, y + 5, 2, 1);
      ctx.fillStyle = "#5fe0ff";
      ctx.fillRect(x + 5, y, 6, 1);
      ctx.fillRect(x + 5, y + 1, 5, 2);
      ctx.fillRect(x + 6, y + 3, 3, 1);
      ctx.fillStyle = "#e0fbff";
      ctx.fillRect(x + 6, y + 1, 1, 1);
      if (Math.floor(b.t * 2 + s.id) % 3 === 0) ctx.fillRect(x + 9, y, 1, 1);
      break;
    case "crystalmine":
      ctx.fillStyle = "#2e2244";
      ctx.fillRect(x + 1, y + 10, 14, 5);
      ctx.fillStyle = "rgba(176,112,255,0.35)";
      ctx.fillRect(x, y + 9, 16, 2);
      // Three crystal spires, the middle one tall.
      ctx.fillStyle = "#6a3aa8";
      ctx.fillRect(x + 2, y + 4, 3, 7);
      ctx.fillRect(x + 6, y - 3, 4, 14);
      ctx.fillRect(x + 11, y + 2, 3, 9);
      ctx.fillStyle = "#b070ff";
      ctx.fillRect(x + 3, y + 3, 1, 7);
      ctx.fillRect(x + 7, y - 4, 2, 14);
      ctx.fillRect(x + 12, y + 1, 1, 9);
      ctx.fillStyle = "#efd8ff";
      ctx.fillRect(x + 7, y - 3, 1, 5);
      ctx.fillRect(x + 3, y + 4, 1, 2);
      if (Math.floor(b.t * 3 + s.id) % 4 === 0) ctx.fillRect(x + 12, y + 2, 1, 1);
      break;
    case "crownmine":
      ctx.fillStyle = "#a8781a";
      ctx.fillRect(x, y + 13, 16, 3);
      ctx.fillStyle = "#e8c22f";
      ctx.fillRect(x + 1, y + 6, 14, 8);
      ctx.fillStyle = "#b8860b";
      ctx.fillRect(x + 1, y + 4, 14, 2);
      ctx.fillRect(x + 3, y + 3, 10, 1);
      ctx.fillStyle = "#fff6d0";
      ctx.fillRect(x + 2, y + 7, 2, 6);
      ctx.fillRect(x + 7, y + 7, 2, 6);
      ctx.fillRect(x + 12, y + 7, 2, 6);
      // The crown on top, with a ruby.
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(x + 4, y, 8, 3);
      ctx.fillRect(x + 4, y - 2, 1, 2);
      ctx.fillRect(x + 7, y - 3, 2, 3);
      ctx.fillRect(x + 11, y - 2, 1, 2);
      ctx.fillStyle = "#e2453c";
      ctx.fillRect(x + 7, y + 1, 2, 1);
      ctx.fillStyle = "#ffffff";
      if (Math.floor(b.t * 2 + s.id) % 3 === 0) ctx.fillRect(x + 13, y + 5, 1, 1);
      break;
    case "catapult":
      ctx.fillStyle = "#5a3a1b";
      ctx.fillRect(x + 1, y + 11, 14, 3);
      ctx.fillStyle = "#2a1a0a";
      ctx.fillRect(x + 2, y + 13, 3, 3);
      ctx.fillRect(x + 11, y + 13, 3, 3);
      ctx.fillStyle = "#8a6438";
      ctx.fillRect(x + 6, y + 4, 2, 8);
      ctx.fillRect(x + 3, y + 2, 10, 2);
      ctx.fillStyle = "#7a7f86";
      ctx.fillRect(x + 11, y, 4, 4);
      break;
    case "clover":
      ctx.fillStyle = "#3f8a3a";
      ctx.fillRect(x + 1, y + 1, 14, 14);
      ctx.fillStyle = "#6ac35a";
      for (const [px, py] of [
        [3, 3],
        [9, 4],
        [5, 9],
        [10, 10],
      ]) {
        ctx.fillRect(x + px, y + py, 2, 2);
        ctx.fillRect(x + px + 2, y + py, 2, 2);
        ctx.fillRect(x + px + 1, y + py + 2, 2, 2);
      }
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(x + 12, y + 2, 2, 2);
      break;
  }
  // A tower's paint: a wash of its colour and a pennant.
  if (s.paint) {
    const c = PAINTS[s.paint].colour;
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = c;
    ctx.fillRect(x + 3, y + 2, 10, 12);
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#2a1a0a";
    ctx.fillRect(x + 1, y - 3, 1, 7);
    ctx.fillStyle = c;
    ctx.fillRect(x + 2, y - 3, 4, 3);
  }
  // A money farm's level, as gold dots across the top (a clover farm has none).
  const mineLevel = ["goldmine", "gemmine", "crystalmine", "crownmine"].indexOf(s.kind as string) + 1;
  if (mineLevel > 0) {
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(x + 1, y - 6, mineLevel * 3 + 1, 4);
    ctx.fillStyle = "#ffe26a";
    for (let i = 0; i < mineLevel; i++) ctx.fillRect(x + 2 + i * 3, y - 5, 2, 2);
  }
  // A money farm of yours: how much more it earns out here.
  if (mine && roleOf(s) === "money") {
    const bonus = farmBonus(b, s.team as Team, s.x, s.y);
    if (bonus > 1.05) {
      ctx.font = "bold 7px monospace";
      const text = `×${Number.isInteger(bonus) ? bonus : bonus.toFixed(2).replace(/0$/, "")}`;
      // Under the farm, clear of its picture.
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(x, y + T, Math.ceil(ctx.measureText(text).width) + 2, 7);
      ctx.fillStyle = "#ffe26a";
      ctx.fillText(text, x + 1, y + T + 6);
    }
  }
  // Whose it is: a strip in its side's colour; a tower's level in gold dots.
  ctx.fillStyle = TEAM_COLOUR[s.team as Team];
  ctx.fillRect(x + 2, y + T - 2, T - 4, 2);
  if (roleOf(s) === "tower" && s.level > 1) {
    ctx.fillStyle = "#ffd23f";
    for (let i = 0; i < s.level - 1; i++) ctx.fillRect(x + 1 + i * 3, y + 1, 2, 2);
  }
  if (mine) {
    ctx.strokeStyle = "rgba(255,210,63,0.5)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
  }
  if (s.hp < s.maxHp) bar(ctx, x + 2, y - 3, 12, s.hp / s.maxHp, mineTeam === null || s.team === mineTeam ? "#6ad06a" : "#e2533c");
  if (b.t - s.struckAt < 0.12) {
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    ctx.fillRect(x, y, T, T);
  }
}

// --- Strikes in flight ---------------------------------------------------------------------------

function drawShot(ctx: CanvasRenderingContext2D, b: Battle, s: Shot, meId: number) {
  const age = b.t - s.at;
  const x0 = s.x0 * T;
  const y0 = s.y0 * T;
  const x1 = s.x1 * T;
  const y1 = s.y1 * T;
  const along = (dur: number) => Math.min(1, age / dur);
  switch (s.kind) {
    case "puff": {
      // A puff of grey smoke (vanishing, copies bursting out or going).
      if (age > 0.6) return;
      const r = (s.r ?? 1) * T * (0.4 + age * 1.6);
      for (let i = 0; i < 10; i++) {
        const a = i * 2.39996;
        ctx.fillStyle = `rgba(${i % 2 ? 220 : 180},${i % 2 ? 220 : 180},${i % 2 ? 230 : 190},${0.75 - age * 1.2})`;
        ctx.fillRect(Math.round(x0 + Math.cos(a) * r * ((i % 3) / 3 + 0.5)) - 2, Math.round(y0 + Math.sin(a) * r * ((i % 3) / 3 + 0.5) - age * 10) - 2, 5, 5);
      }
      return;
    }
    case "blink": {
      // A jump: a purple swirl where it left and where it landed, and a faint trail between.
      if (age > 0.5) return;
      ctx.fillStyle = `rgba(190,140,255,${0.5 - age})`;
      for (let i = 0; i <= 10; i++) ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / 10) - 1, Math.round(y0 + ((y1 - y0) * i) / 10) - 1, 2, 2);
      for (const [cx, cy] of [
        [x0, y0],
        [x1, y1],
      ]) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + age * 12;
          const r = 3 + age * 18;
          ctx.fillStyle = i % 2 ? "rgba(220,180,255,0.9)" : "rgba(140,90,230,0.9)";
          ctx.fillRect(Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r) - 1, 3, 3);
        }
      }
      return;
    }
    case "miss": {
      if (age > 0.6) return;
      ctx.font = "bold 8px monospace";
      ctx.fillStyle = `rgba(230,230,230,${1 - age * 1.5})`;
      ctx.fillText("miss", Math.round(x1) - 9, Math.round(y1 - 6 - age * 14));
      return;
    }
    case "trophy": {
      // Trophies you won: "+N 🏆" rising where you won them.
      if (s.who !== meId || age > 1.1) return;
      const text = `+${s.r ?? 0}`;
      const ty = Math.round(y0 - 10 - age * 22);
      ctx.globalAlpha = Math.min(1, 1.6 - age * 1.4);
      ctx.font = "bold 10px monospace";
      ctx.fillStyle = "#1a1408";
      ctx.fillText(text, Math.round(x0) - 9, ty + 1);
      ctx.fillStyle = "#ffe26a";
      ctx.fillText(text, Math.round(x0) - 10, ty);
      const w = ctx.measureText(text).width;
      // A little pixel cup.
      const cx = Math.round(x0) - 10 + w + 2;
      ctx.fillStyle = "#e8b31f";
      ctx.fillRect(cx, ty - 7, 6, 4);
      ctx.fillRect(cx + 2, ty - 3, 2, 2);
      ctx.fillRect(cx + 1, ty - 1, 4, 1);
      ctx.fillStyle = "#fff3b0";
      ctx.fillRect(cx + 1, ty - 6, 1, 2);
      ctx.globalAlpha = 1;
      return;
    }
    case "spit": {
      const k = along(0.3);
      if (k >= 1) {
        if (age > 0.5) return;
        ctx.fillStyle = `rgba(160,220,90,${0.6 - (age - 0.3) * 3})`;
        ctx.beginPath();
        ctx.arc(x1, y1, T * 0.9, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 8;
      ctx.fillStyle = "#b8e070";
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
      ctx.fillStyle = "#f0ffd0";
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 2, 1);
      return;
    }
    case "shock": {
      if (age > 0.22) return;
      ctx.strokeStyle = age < 0.1 ? "#ffffff" : "#9fe0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 1; i < 8; i++) {
        const k = i / 8;
        const j = ((i * 7 + Math.floor(age * 60)) % 5) - 2;
        ctx.lineTo(x0 + (x1 - x0) * k + j * 2, y0 + (y1 - y0) * k - j * 2);
      }
      ctx.lineTo(x1, y1);
      ctx.stroke();
      return;
    }
    case "magic": {
      const k = along(0.25);
      if (k >= 1) {
        if (age > 0.4) return;
        ctx.fillStyle = `rgba(200,140,255,${0.8 - age * 2})`;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + age * 8;
          ctx.fillRect(Math.round(x1 + Math.cos(a) * (6 + age * 20)) - 1, Math.round(y1 + Math.sin(a) * (6 + age * 20)) - 1, 2, 2);
        }
        return;
      }
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k;
      ctx.fillStyle = "rgba(176,112,255,0.45)";
      ctx.fillRect(Math.round(x) - 5, Math.round(y) - 5, 10, 10);
      ctx.fillStyle = "#e8c8ff";
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
      ctx.fillStyle = "rgba(176,112,255,0.5)";
      ctx.fillRect(Math.round(x - (x1 - x0) * 0.08) - 2, Math.round(y - (y1 - y0) * 0.08) - 2, 3, 3);
      return;
    }
    case "ice": {
      const k = along(0.25);
      if (k >= 1) {
        if (age > 0.5) return;
        const rr = (s.r ?? 1) * T * (0.4 + age);
        ctx.strokeStyle = `rgba(190,235,255,${0.9 - age * 1.6})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x1, y1, rr, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 4;
      ctx.fillStyle = "#c8f0ff";
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 3, 3, 6);
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 1, 7, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      return;
    }
    case "fruit": {
      // A mango lobbed in an arc.
      const k = along(0.3);
      if (k >= 1) return;
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 10;
      ctx.fillStyle = "#f0902a";
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 4);
      ctx.fillStyle = "#5cbf4a";
      ctx.fillRect(Math.round(x), Math.round(y) - 3, 2, 1);
      return;
    }
    case "vine": {
      // A vine lashing out and wrapping round.
      if (age > 0.6) return;
      const k = along(0.2);
      ctx.strokeStyle = `rgba(63,143,58,${1 - age})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const t = (i / 12) * k;
        const px = x0 + (x1 - x0) * t + Math.sin(t * 18) * 3 * -((y1 - y0) / (Math.hypot(x1 - x0, y1 - y0) || 1));
        const py = y0 + (y1 - y0) * t + Math.sin(t * 18) * 3 * ((x1 - x0) / (Math.hypot(x1 - x0, y1 - y0) || 1));
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.fillStyle = "#6cc24a";
      for (let i = 1; i < 4; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * k * (i / 4)) - 1, Math.round(y0 + (y1 - y0) * k * (i / 4)) - 1, 3, 2);
      return;
    }
    case "leaf": {
      // Leaves swirling up where a tree's planted or calls out its creatures.
      if (age > 0.7) return;
      const r = (s.r ?? 1) * T * (0.3 + age);
      for (let i = 0; i < 8; i++) {
        const a = i * 0.785 + age * 4;
        ctx.fillStyle = i % 2 ? `rgba(108,194,74,${0.9 - age})` : `rgba(63,143,58,${0.9 - age})`;
        ctx.fillRect(Math.round(x1 + Math.cos(a) * r) - 1, Math.round(y1 + Math.sin(a) * r - age * 12) - 1, 3, 2);
      }
      return;
    }
    case "pebble":
    case "peck":
    case "bolt": {
      const k = along(0.22);
      if (k >= 1) return;
      const x = x0 + (x1 - x0) * k;
      const y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * (s.kind === "pebble" ? 6 : 2);
      ctx.fillStyle = s.kind === "pebble" ? "#c9c9c9" : s.kind === "peck" ? "#1a1a22" : "#c06aff";
      ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
      if (s.kind === "bolt") {
        ctx.fillStyle = "rgba(192,106,255,0.4)";
        ctx.fillRect(Math.round(x) - 4, Math.round(y) - 4, 8, 8);
      }
      return;
    }
    case "bee": {
      const k = along(0.35);
      if (k >= 1) return;
      const x = x0 + (x1 - x0) * k + Math.sin(age * 40) * 3;
      const y = y0 + (y1 - y0) * k + Math.cos(age * 33) * 3;
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
      ctx.fillStyle = "#2a1a0a";
      ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 2);
      return;
    }
    case "zap": {
      if (age > 0.18) return;
      ctx.strokeStyle = "#dff4ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let i = 1; i < 5; i++) {
        const k = i / 5;
        ctx.lineTo(x0 + (x1 - x0) * k + ((i * 7 + Math.floor(age * 60)) % 7) - 3, y0 + (y1 - y0) * k + ((i * 5 + Math.floor(age * 50)) % 7) - 3);
      }
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = "rgba(120,190,255,0.5)";
      ctx.lineWidth = 4;
      ctx.stroke();
      return;
    }
    case "ring":
    case "howl":
    case "roar": {
      const dur = s.kind === "ring" ? 0.3 : 0.5;
      if (age > dur) return;
      ctx.strokeStyle = s.kind === "ring" ? "rgba(255,226,120,0.9)" : s.kind === "howl" ? "rgba(255,210,63,0.7)" : "rgba(220,220,230,0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x0, y0, (s.r ?? 2) * T * (0.3 + 0.7 * (age / dur)), 0, Math.PI * 2);
      ctx.stroke();
      return;
    }
    case "breath": {
      if (age > 0.45) return;
      const dx = x1 - x0;
      const dy = y1 - y0;
      for (let i = 0; i < 26; i++) {
        const k = ((i * 0.37 + age * 3) % 1) * Math.min(1, age / 0.15);
        const spread = (((i * 13) % 11) - 5) / 5;
        const x = x0 + dx * k - dy * k * spread * 0.6;
        const y = y0 + dy * k + dx * k * spread * 0.6;
        ctx.fillStyle = i % 3 === 0 ? "#fff3b0" : i % 3 === 1 ? "#ffb02e" : "#e2531d";
        const size = 6 - Math.floor(k * 3);
        ctx.fillRect(Math.round(x) - size / 2, Math.round(y) - size / 2, size, size);
      }
      return;
    }
    case "fire": {
      if (age > 0.25) return;
      for (let i = 0; i < 8; i++) {
        const k = (i / 8 + age * 4) % 1;
        ctx.fillStyle = i % 2 ? "#ffb02e" : "#e2531d";
        ctx.fillRect(Math.round(x0 + (x1 - x0) * k) - 2 + ((i * 3) % 5) - 2, Math.round(y0 + (y1 - y0) * k) - 2 + ((i * 7) % 5) - 2, 4, 4);
      }
      return;
    }
    case "heal":
    case "soar": {
      if (age > 0.5) return;
      ctx.fillStyle = s.kind === "heal" ? "rgba(140,255,170,0.9)" : "rgba(230,230,230,0.8)";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 4 + age * 30;
        ctx.fillRect(Math.round(x0 + Math.cos(a) * r) - 1, Math.round(y0 + Math.sin(a) * r - age * (s.kind === "heal" ? 20 : 0)) - 1, 3, 3);
      }
      return;
    }
    case "dash": {
      if (age > 0.4) return;
      ctx.fillStyle = `rgba(210,200,180,${0.8 - age * 2})`;
      for (let i = 0; i < 8; i++) {
        const k = i / 8;
        ctx.fillRect(Math.round(x0 + (x1 - x0) * k) - 3 + ((i * 5) % 7) - 3, Math.round(y0 + (y1 - y0) * k) - 3 + ((i * 3) % 7) - 3, 5, 5);
      }
      return;
    }
    case "quake":
    case "frost": {
      const dur = 0.5;
      if (age > dur) return;
      const rr = (s.r ?? 2) * T * (0.3 + 0.7 * (age / dur));
      ctx.strokeStyle = s.kind === "frost" ? "rgba(170,225,255,0.9)" : "rgba(150,110,60,0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x0, y0, rr, 0, Math.PI * 2);
      ctx.stroke();
      if (s.kind === "quake") {
        ctx.strokeStyle = "rgba(60,40,20,0.8)";
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + 0.4;
          ctx.beginPath();
          ctx.moveTo(x0 + Math.cos(a) * rr * 0.3, y0 + Math.sin(a) * rr * 0.3);
          ctx.lineTo(x0 + Math.cos(a + 0.2) * rr * 0.7, y0 + Math.sin(a + 0.2) * rr * 0.7);
          ctx.lineTo(x0 + Math.cos(a) * rr, y0 + Math.sin(a) * rr);
          ctx.stroke();
        }
      }
      return;
    }
    case "boom": {
      if (age > 0.5) return;
      const rr = (s.r ?? 2) * T * Math.min(1, 0.4 + age * 3);
      ctx.fillStyle = `rgba(255,160,40,${0.55 - age})`;
      ctx.beginPath();
      ctx.arc(x0, y0, rr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,240,170,${0.8 - age * 1.5})`;
      ctx.beginPath();
      ctx.arc(x0, y0, rr * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#4a3a2a";
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.fillRect(Math.round(x0 + Math.cos(a) * rr * (0.6 + age)) - 2, Math.round(y0 + Math.sin(a) * rr * (0.6 + age)) - 2, 3, 3);
      }
      return;
    }
    case "boulder":
    case "rock":
    case "flask":
    case "star":
    case "arrow":
    case "boomerang": {
      const dur = s.kind === "rock" ? 0.45 : s.kind === "boulder" ? 0.35 : s.kind === "flask" ? 0.35 : 0.22;
      const k = along(dur);
      if (k >= 1) return;
      const lift = s.kind === "rock" ? 22 : s.kind === "flask" ? 12 : 0;
      const x = Math.round(x0 + (x1 - x0) * k);
      const y = Math.round(y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * lift);
      if (s.kind === "boulder" || s.kind === "rock") {
        const size = s.kind === "boulder" ? 10 : 7;
        ctx.fillStyle = "#6f6a63";
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
        ctx.fillStyle = "#9a958e";
        ctx.fillRect(x - size / 2 + 1, y - size / 2 + 1, size / 2, size / 2);
      } else if (s.kind === "flask") {
        ctx.fillStyle = "#7ad07a";
        ctx.fillRect(x - 2, y - 3, 5, 6);
        ctx.fillStyle = "#ff8a2a";
        ctx.fillRect(x - 1, y - 1, 3, 3);
      } else if (s.kind === "star") {
        ctx.fillStyle = "#fff07a";
        ctx.fillRect(x - 1, y - 4, 3, 9);
        ctx.fillRect(x - 4, y - 1, 9, 3);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, 1, 1);
      } else if (s.kind === "arrow") {
        ctx.strokeStyle = "#e8e0cc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        ctx.moveTo(x - ((x1 - x0) / l) * 8, y - ((y1 - y0) / l) * 8);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        const a = age * 30;
        ctx.fillStyle = "#a0743a";
        ctx.fillRect(x + Math.round(Math.cos(a) * 3) - 2, y + Math.round(Math.sin(a) * 3) - 2, 4, 4);
        ctx.fillRect(x - Math.round(Math.cos(a) * 3) - 2, y - Math.round(Math.sin(a) * 3) - 2, 4, 4);
      }
      return;
    }
    case "stampede": {
      const k = along(0.7);
      if (k >= 1) return;
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [nx, ny] = [-(y1 - y0) / l, (x1 - x0) / l];
      for (let i = 0; i < 5; i++) {
        const kk = Math.max(0, k - i * 0.06);
        const side = (i - 2) * 6;
        const x = Math.round(x0 + (x1 - x0) * kk + nx * side);
        const y = Math.round(y0 + (y1 - y0) * kk + ny * side);
        ctx.fillStyle = "#6a4a32";
        ctx.fillRect(x - 4, y - 3, 9, 7);
        ctx.fillStyle = "#f2ecd6";
        ctx.fillRect(x - 3, y + 2, 2, 2);
        ctx.fillRect(x + 2, y + 2, 2, 2);
        ctx.fillStyle = "rgba(200,180,150,0.6)";
        ctx.fillRect(x - 6 - Math.round(((x1 - x0) / l) * 6), y - 2 - Math.round(((y1 - y0) / l) * 6), 4, 4);
      }
      return;
    }
    case "summon": {
      if (age > 0.6) return;
      ctx.fillStyle = "rgba(190,140,255,0.9)";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + age * 6;
        const r = (s.r ?? 2) * T * (0.4 + age);
        ctx.fillRect(Math.round(x0 + Math.cos(a) * r) - 1, Math.round(y0 + Math.sin(a) * r) - 1, 3, 3);
      }
      return;
    }
    case "gold": {
      if (age > 0.8) return;
      ctx.font = "bold 9px monospace";
      ctx.fillStyle = "#1a1408";
      ctx.fillText(`+${Math.round(s.r ?? 0)}`, Math.round(x0) - 7, Math.round(y0 - age * 20) + 1);
      ctx.fillStyle = "#ffd23f";
      ctx.fillText(`+${Math.round(s.r ?? 0)}`, Math.round(x0) - 8, Math.round(y0 - age * 20));
      return;
    }
    case "crit": {
      if (age > 0.25) return;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(x1) - 6 + i * 4, Math.round(y1) - 6 + ((i * 3) % 4) * 2, 3, 7);
      ctx.fillStyle = "#ff4a3a";
      ctx.font = "bold 10px monospace";
      ctx.fillText("!", Math.round(x1) + 6, Math.round(y1) - 6);
      return;
    }
    default: {
      // A bite, a claw, a horn, a tusk, a bump: a quick white snap at what was struck.
      if (age > 0.15) return;
      ctx.fillStyle = s.kind === "claw" ? "#ffe3b0" : "#ffffff";
      for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(x1) - 4 + i * 3, Math.round(y1) - 4 + ((i * 2) % 3) * 2, 2, 5);
    }
  }
}

// --- The whole picture ---------------------------------------------------------------------------

export interface BattleView {
  /** Whose screen: their pilot id. */
  me: string;
  /** What's picked to build (or ⬆ upgrade), for the outlines round your sheep. */
  build: BuildChoice;
  /** Letters on the outlines (on a keyboard). */
  keys: boolean;
  /** The tower you've picked to paint (-1: none; then the nearest of yours within reach). */
  paintPick?: number;
}

export function drawBattle(ctx: CanvasRenderingContext2D, b: Battle, ground: HTMLCanvasElement, cam: { x: number; y: number }, view: BattleView) {
  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.fillStyle = b.terrain === "clouds" ? "#86bdf0" : "#1d1f24";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  ctx.drawImage(ground, 0, 0);
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;
  const seen = (x: number, y: number, pad = 3) => x * T > cam.x - pad * T && y * T > cam.y - pad * T && x * T < cam.x + vw + pad * T && y * T < cam.y + vh + pad * T;
  const me = b.units.find((u) => u.hero && u.hero.pilot === view.me) ?? null;
  const mineTeam: Team | null = me ? (me.team as Team) : null;
  // Lava glows.
  if (b.terrain === "volcano") {
    const beat = Math.floor(b.t * 3);
    ctx.fillStyle = "#ffe08a";
    for (let k = 0; k < b.ground.length; k++) {
      if (b.ground[k] !== GROUND.lava || (k * 7 + beat) % 11 !== 0) continue;
      const x = k % b.w;
      const y = (k - x) / b.w;
      if (!seen(x, y)) continue;
      ctx.fillRect(x * T + ((k + beat) % 10) + 3, y * T + ((k * 3 + beat) % 10) + 3, 2, 2);
    }
  }
  if (b.switches.length) drawGates(ctx, b, seen);
  // The bases, then the sheep's buildings.
  for (const s of b.buildings.values()) if (!isSheepBuilt(s) && seen(s.x, s.y, 5)) drawStruct(ctx, b, s, mineTeam);
  // Vines between an orangutan's posts, leaves along them.
  for (const [p, q] of vinePairs(b)) {
    if (!seen(p.x, p.y, 10) && !seen(q.x, q.y, 10)) continue;
    const a = centre(p);
    const z = centre(q);
    ctx.strokeStyle = p.team === SUN ? "rgba(90,170,70,0.85)" : "rgba(120,150,50,0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    const n = Math.max(2, Math.round(Math.hypot(z.x - a.x, z.y - a.y) * 2));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const sag = Math.sin(t * Math.PI) * 3;
      const px = (a.x + (z.x - a.x) * t) * T;
      const py = (a.y + (z.y - a.y) * t) * T - 4 + sag;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = "#6cc24a";
    for (let i = 1; i < n; i += 2) {
      const t = i / n;
      ctx.fillRect(Math.round((a.x + (z.x - a.x) * t) * T) - 1, Math.round((a.y + (z.y - a.y) * t) * T - 4 + Math.sin(t * Math.PI) * 3) - 1, 3, 2);
    }
    ctx.fillStyle = p.team === SUN ? TEAM_COLOUR[SUN] : TEAM_COLOUR[MOON];
    ctx.fillRect(Math.round(((a.x + z.x) / 2) * T) - 1, Math.round(((a.y + z.y) / 2) * T) - 2, 2, 2);
  }
  // Your orangutan's troop: where it gathers (a little flag), while it's steered off from you.
  if (me && me.kind === "orangutan" && me.hero && !me.dead && (me.hero.troop.x || me.hero.troop.y)) {
    const c = centre(me);
    const rx = (c.x + me.hero.troop.x) * T;
    const ry = (c.y + me.hero.troop.y) * T;
    ctx.strokeStyle = "rgba(255,210,63,0.5)";
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(c.x * T, c.y * T);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#3a2a1a";
    ctx.fillRect(rx - 1, ry - 12, 2, 13);
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(rx + 1, ry - 12, 7, 5);
  }
  // Electric fences between shock posts, crackling now and then.
  for (const [p, q] of shockPairs(b)) {
    if (!seen(p.x, p.y, 10) && !seen(q.x, q.y, 10)) continue;
    const a = centre(p);
    const z = centre(q);
    ctx.strokeStyle = p.team === SUN ? "rgba(150,210,255,0.35)" : "rgba(255,170,150,0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.lineDashOffset = -Math.floor(b.t * 12) % 6;
    ctx.beginPath();
    ctx.moveTo(a.x * T, a.y * T - 4);
    ctx.lineTo(z.x * T, z.y * T - 4);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }
  for (const s of b.buildings.values()) if (isSheepBuilt(s) && !s.dead && seen(s.x, s.y)) drawBuilt(ctx, b, s, Boolean(me && s.owner === me.id), mineTeam);
  // Gold lying about.
  for (const [k, v] of b.drops) {
    const gx = k % b.w;
    const gy = (k - gx) / b.w;
    if (!seen(gx, gy)) continue;
    const nx = gx * T;
    const ny = gy * T;
    const big = v >= 40;
    ctx.fillStyle = "#6a4a10";
    ctx.fillRect(nx + 4, ny + 6, 8, 6);
    ctx.fillRect(nx + 5, ny + 5, 6, 8);
    ctx.fillStyle = "#e8b31f";
    ctx.fillRect(nx + 5, ny + 6, 6, 5);
    if (big) ctx.fillRect(nx + 9, ny + 3, 4, 4);
    ctx.fillStyle = "#ffe26a";
    ctx.fillRect(nx + 6, ny + 6, 3, 2);
    if (Math.floor(b.t * 2 + k) % 5 === 0) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(nx + 6, ny + 6, 1, 1);
      ctx.fillRect(nx + 12, ny + 4, 1, 1);
    }
  }
  // Burning ground.
  for (const z of b.zones) {
    if (!seen(z.x, z.y, z.r + 2) || z.until <= b.t) continue;
    ctx.fillStyle = "rgba(255,110,30,0.22)";
    ctx.beginPath();
    ctx.arc(z.x * T, z.y * T, z.r * T, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < Math.round(z.r * 6); i++) {
      const a = i * 2.39996 + Math.floor(b.t * 6) * 0.7;
      const rr = ((i * 37) % 100) / 100;
      ctx.fillStyle = i % 3 === 0 ? "#fff3b0" : i % 3 === 1 ? "#ffb02e" : "#e2531d";
      ctx.fillRect(Math.round(z.x * T + Math.cos(a) * rr * z.r * T) - 1, Math.round(z.y * T + Math.sin(a) * rr * z.r * T) - 2 - (Math.floor(b.t * 10 + i) % 3), 3, 3);
    }
  }
  // Picking where a money farm goes: the five zones, gold-tinted, deeper toward their base.
  if (me && !me.dead && me.kind === "sheep" && view.build !== "upgrade" && view.build !== "troop" && BUILDS[view.build].role === "money") {
    const x0 = Math.max(0, Math.floor(cam.x / T));
    const y0 = Math.max(0, Math.floor(cam.y / T));
    const x1 = Math.min(b.w - 1, Math.ceil((cam.x + vw) / T));
    const y1 = Math.min(b.h - 1, Math.ceil((cam.y + vh) / T));
    const team = me.team as Team;
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++) {
        const z = farmZone(b, team, tx, ty);
        if (z > 0) {
          ctx.fillStyle = ZONE_TINT[z];
          ctx.fillRect(tx * T, ty * T, T, T);
        }
        // The edge into the next zone.
        if (tx < x1 && farmZone(b, team, tx + 1, ty) !== z) {
          ctx.fillStyle = "rgba(255,226,106,0.7)";
          ctx.fillRect(tx * T + T - 1, ty * T, 2, T);
        }
        if (ty < y1 && farmZone(b, team, tx, ty + 1) !== z) {
          ctx.fillStyle = "rgba(255,226,106,0.7)";
          ctx.fillRect(tx * T, ty * T + T - 1, T, 2);
        }
      }
  }
  // Your tower that 🎨 would paint just now.
  if (me && !me.dead && me.kind === "sheep") {
    const pt = paintTarget(b, me, view.paintPick ?? -1) ?? paintTarget(b, me);
    if (pt) {
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.setLineDash([2, 2]);
      ctx.lineWidth = 1;
      ctx.strokeRect(pt.x * T - 0.5, pt.y * T - 0.5, T + 1, T + 1);
      ctx.setLineDash([]);
      ctx.font = "9px monospace";
      ctx.fillText("🎨", pt.x * T + T - 4, pt.y * T - 1);
    }
  }
  // Where your sheep would build (or upgrade), for each of I J K L (and your orangutan drop a vine post or make an oasis).
  if (me && !me.dead && (me.kind === "sheep" || (me.kind === "orangutan" && (view.build === "vine" || view.build === "oasis")))) {
    ctx.font = "bold 9px monospace";
    ctx.lineWidth = 1;
    for (const dir of ["up", "left", "down", "right"] as Dir[]) {
      const { x, y } = buildSpot(me, dir);
      if (view.build === "upgrade") {
        const up = upgradeOf(b, me, dir);
        if (!up) continue;
        ctx.strokeStyle = up.why ? "rgba(160,30,20,0.5)" : "rgba(255,225,74,0.9)";
        ctx.strokeRect(up.s.x * T + 1.5, up.s.y * T + 1.5, T - 3, T - 3);
        ctx.globalAlpha = up.why ? 0.5 : 1;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(up.to, up.s.x * T, up.s.y * T - 1);
        ctx.globalAlpha = 1;
        continue;
      }
      const ok = !whyNotBuild(b, me, dir, view.build as BuildId);
      const own = b.buildings.get(b.bAt[y * b.w + x] ?? -1);
      if (own && own.owner !== me.id) continue;
      ctx.strokeStyle = own ? "rgba(255,210,63,0.7)" : ok ? "rgba(255,255,255,0.55)" : "rgba(160,30,20,0.35)";
      ctx.strokeRect(x * T + 1.5, y * T + 1.5, T - 3, T - 3);
      if (view.keys && ok && !own) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillText(ACT_LETTER[dir], x * T + 5, y * T + 11);
      }
      // A money farm here would earn this much more.
      if (ok && !own && BUILDS[view.build as BuildId].role === "money") {
        const bonus = farmBonus(b, me.team as Team, x, y);
        if (bonus > 1.05) {
          ctx.font = "bold 7px monospace";
          ctx.fillStyle = "#ffe26a";
          ctx.fillText(`×${bonus}`, x * T, y * T - 1);
          ctx.font = "bold 9px monospace";
        }
      }
    }
  }
  // Fighters, then heroes (yours last, on top).
  for (const u of b.units) if (!u.hero && !u.dead && u.kind !== "decoy" && seen(u.x, u.y)) drawFighter(ctx, b, u, mineTeam);
  // A sheep's copies look just like it (your own side's a little see-through, so you know).
  for (const u of b.units) {
    if (u.kind !== "decoy" || u.dead || !seen(u.x, u.y)) continue;
    const owner = b.byId.get(u.owner);
    if (!owner || !isHero(owner)) continue;
    const ours = mineTeam !== null && u.team === mineTeam;
    if (ours) ctx.globalAlpha = 0.55;
    drawHero(ctx, b, { ...u, kind: owner.kind, hero: owner.hero } as BUnit, false, mineTeam, owner.hero.name);
    ctx.globalAlpha = 1;
  }
  for (const u of b.units) {
    if (!isHero(u) || u.dead || u === me || !seen(u.x, u.y)) continue;
    // Hidden by a ghost veil: only its own side sees it (faintly).
    if (b.t < u.hero.vanishUntil && u.team !== mineTeam) continue;
    drawHero(ctx, b, u, false, mineTeam, u.hero.name);
  }
  if (me && !me.dead) drawHero(ctx, b, me, true, mineTeam, me.hero!.name);
  // What you're going for: red corner marks round it.
  if (me && me.hero && me.hero.force >= 0 && me.hero.forceUntil > b.t) {
    const e = b.byId.get(me.hero.force) ?? b.buildings.get(me.hero.force);
    if (e && !e.dead) {
      const [ex, ey] = "hero" in e ? placeOf(e, b.t, stepTime(b, e)) : [e.x, e.y];
      const px = Math.round(ex * T) - 2;
      const py = Math.round(ey * T) - 2;
      const size = e.size * T + 4;
      const k = 3 + (Math.floor(b.t * 4) % 2);
      ctx.fillStyle = "#ff3b2f";
      for (const [cx, cy, sx, sy] of [
        [px, py, 1, 1],
        [px + size, py, -1, 1],
        [px, py + size, 1, -1],
        [px + size, py + size, -1, -1],
      ]) {
        ctx.fillRect(sx > 0 ? cx : cx - k, sy > 0 ? cy : cy - 2, k, 2);
        ctx.fillRect(sx > 0 ? cx : cx - 2, sy > 0 ? cy : cy - k, 2, k);
      }
    }
  }
  const meId = me ? me.id : -2;
  for (const s of b.shots) if (seen(s.x0, s.y0, 8) || seen(s.x1, s.y1, 8)) drawShot(ctx, b, s, meId);
  // Meteors and bombs on their way: a shrinking ring where they'll land, and the rock coming down.
  for (const p of b.pending) {
    if (!seen(p.x, p.y, p.r + 2)) continue;
    const left = Math.max(0, p.at - b.t);
    ctx.strokeStyle = p.team === mineTeam ? "rgba(255,210,63,0.8)" : "rgba(255,70,50,0.9)";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(p.x * T, p.y * T, p.r * T * (0.5 + left / 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (left < 0.7) {
      const fy = p.y * T - left * 160;
      ctx.fillStyle = "#e2531d";
      ctx.fillRect(Math.round(p.x * T) - 5, Math.round(fy) - 5, 10, 10);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(Math.round(p.x * T) - 2, Math.round(fy) - 2, 4, 4);
    }
  }
  ctx.restore();
}

/** The little map in a corner: the ground, the bases, everyone, and the part on screen. */
/** The five money-farm zones for a side, as a picture the size of the little map (made once). */
const zoneMaps = new WeakMap<Battle, Partial<Record<Team, HTMLCanvasElement>>>();
function zoneMap(b: Battle, team: Team): HTMLCanvasElement {
  const kept = zoneMaps.get(b) ?? {};
  zoneMaps.set(b, kept);
  if (kept[team]) return kept[team]!;
  const c = document.createElement("canvas");
  c.width = b.w;
  c.height = b.h;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const z = farmZone(b, team, x, y);
      const edge = (x + 1 < b.w && farmZone(b, team, x + 1, y) !== z) || (y + 1 < b.h && farmZone(b, team, x, y + 1) !== z);
      ctx.fillStyle = edge ? "rgba(255,226,106,0.8)" : ZONE_TINT[z];
      ctx.fillRect(x, y, 1, 1);
    }
  kept[team] = c;
  return c;
}

export function drawMiniMap(ctx: CanvasRenderingContext2D, b: Battle, mini: HTMLCanvasElement, cam: { x: number; y: number }, at: { x: number; y: number; scale: number }, me: string, zones = false) {
  const { x, y, scale } = at;
  const w = b.w * scale;
  const h = b.h * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = "#000000";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.drawImage(mini, x, y, w, h);
  ctx.globalAlpha = 1;
  const mine = zones ? b.units.find((u) => u.hero && u.hero.pilot === me) : undefined;
  if (mine) ctx.drawImage(zoneMap(b, mine.team as Team), x, y, w, h);
  // Open gates, in their holder's colour.
  if (b.switches.length) {
    const tiles = gateTiles.get(b) ?? [];
    for (const k of tiles) {
      const owner = b.gateOwner[b.gate[k]];
      if (owner < 0) continue;
      ctx.fillStyle = TEAM_COLOUR[owner as Team];
      ctx.fillRect(x + (k % b.w) * scale, y + Math.floor(k / b.w) * scale, Math.max(1, scale), Math.max(1, scale));
    }
  }
  for (const s of b.buildings.values()) {
    if (s.dead) continue;
    // Castles no one holds: white.
    ctx.fillStyle = isSheepBuilt(s) ? (s.team === SUN ? "#9fd3ff" : "#ffc2b8") : s.team === NEUTRAL ? "#f2f2f2" : TEAM_COLOUR[s.team];
    const size = isSheepBuilt(s) ? 1 : Math.max(2, s.size);
    ctx.fillRect(x + s.x * scale, y + s.y * scale, size * scale, size * scale);
    if (!isSheepBuilt(s)) {
      ctx.strokeStyle = s.team === NEUTRAL ? "#555555" : TEAM_DARK[s.team];
      ctx.lineWidth = 1;
      ctx.strokeRect(x + s.x * scale + 0.5, y + s.y * scale + 0.5, size * scale - 1, size * scale - 1);
    }
  }
  ctx.fillStyle = "#ffd23f";
  for (const k of b.drops.keys()) ctx.fillRect(x + (k % b.w) * scale, y + Math.floor(k / b.w) * scale, Math.max(1, scale), Math.max(1, scale));
  const meUnit = b.units.find((u) => u.hero && u.hero.pilot === me);
  const meTeam = meUnit ? meUnit.team : null;
  for (const u of b.units) {
    if (u.dead) continue;
    const c = centre(u);
    // Hidden heroes don't show to the other side; a sheep's copies show to them as the sheep.
    if (u.hero && b.t < u.hero.vanishUntil && u.team !== meTeam) continue;
    if (u.kind === "decoy") {
      if (u.team === meTeam) continue;
      ctx.fillStyle = TEAM_COLOUR[u.team as Team];
      ctx.fillRect(x + c.x * scale - 2, y + c.y * scale - 2, 5, 5);
      ctx.fillStyle = "#000000";
      ctx.fillRect(x + c.x * scale - 1, y + c.y * scale - 1, 1, 1);
      continue;
    }
    if (u.hero) {
      ctx.fillStyle = u.hero.pilot === me ? "#ffd23f" : TEAM_COLOUR[u.team as Team];
      ctx.fillRect(x + c.x * scale - 2, y + c.y * scale - 2, 5, 5);
      ctx.fillStyle = "#000000";
      ctx.fillRect(x + c.x * scale - 1, y + c.y * scale - 1, 1, 1);
    } else if (u.team === NEUTRAL && u.size === 2) {
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(x + c.x * scale - 3, y + c.y * scale - 3, 7, 7);
      ctx.fillStyle = "#7a4e2c";
      ctx.fillRect(x + c.x * scale - 2, y + c.y * scale - 2, 5, 5);
    } else {
      ctx.fillStyle = u.team === NEUTRAL ? "#e8c060" : u.team === SUN ? "#bfe0ff" : "#ffb3a8";
      ctx.fillRect(x + c.x * scale - 1, y + c.y * scale - 1, 2, 2);
    }
  }
  // The part on screen.
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + (cam.x / T) * scale + 0.5, y + (cam.y / T) * scale + 0.5, (ctx.canvas.width / T) * scale, (ctx.canvas.height / T) * scale);
  ctx.restore();
}

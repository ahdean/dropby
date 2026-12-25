/**
 * Pictures of people, from a look (src/lib/adventure/looks.ts): pixel art of
 * figures with real proportions, cel shaded, with coloured lines. The parts
 * are in ./people: the drawing board (canvas), colours and light, the
 * skeleton with its builds and poses (rig), skin (body), face, hair, clothes,
 * hats and extras. Here they're put together, back to front, and coloured.
 */
import { sprite, type Sprite } from "@/components/mara/sprites";
import {
  choiceOf,
  lookKey,
  type AngleP,
  type BeardP,
  type BottomP,
  type ColourChoice,
  type EyeP,
  type FaceP,
  type GlassesP,
  type HairBandP, type HairP,
  type HatP,
  type JewelP,
  type LightChoice,
  type Look,
  type LookPart,
  type MouthP,
  type PoseP,
  type Sex,
  type ShoeP,
  type SkinChoice,
  type TopP,
} from "@/lib/adventure/looks";
import type { ArmsP, BuildP, ChestP, LegsP, ShouldersP, WaistP } from "@/lib/adventure/shapes";
import { Art, DEEP, LINE, SHADE, type View } from "./people/canvas";
import { LIGHTS, mix, mixC, ramp, rgb, skinRamp, type RGB, type Ramp, hairRamp } from "./people/colours";
import { M, drawArm, drawFoot, drawLeg, drawTrunk, neckShadow } from "./people/body";
import { drawBeard, drawEyes, drawHead, drawMarks, drawMouth, drawNose, makeFace } from "./people/face";
import { makeHair } from "./people/hair";
import { makeRig, type Rig } from "./people/rig";
import { drawBottom, drawCape, drawShoe, drawWaistband, chestInFront, drawTop, drawTopBack, intoPocket, makeOutfit, sleeve, type Outfit } from "./people/clothes";
import { drawGlasses, drawEarrings, drawNeckwear, drawWrist } from "./people/extras";
import { drawHat, drawHatBack, hatFit } from "./people/hats";

export { mix };
export type { View };
export type ViewName = "full" | "portrait";

/** The two pictures: all of someone, and from the chest up, with about as many pixels. A portrait's place is set by where the head is. */
export const VIEWS: Record<ViewName, View> = {
  full: { x: 0, y: 0, w: 200, h: 374, scale: 2 },
  portrait: { x: 49, y: 24, w: 102, h: 102, scale: 2.676 },
};

/** How finely a picture is drawn: every pixel, about half (while the fine one's on its way), or small, for small places. */
export type Quality = "high" | "mid" | "low";
export const FINENESS: Record<ViewName, Record<Quality, number>> = {
  full: { high: 1, mid: 0.5, low: 0.25 },
  portrait: { high: 1, mid: 0.5, low: 0.5 },
};

export interface Raster {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}

const p = <T>(look: Look, part: LookPart): T => (choiceOf(look, part) as unknown as { p: T }).p;
const colour = (look: Look, part: LookPart) => choiceOf<ColourChoice>(look, part).hex;

/** The colours of a look: six tones for each material. */
export function personRamps(look: Look): Record<number, Ramp> {
  const light = LIGHTS[choiceOf<LightChoice>(look, "light").light] ?? LIGHTS.day;
  const skin = choiceOf<SkinChoice>(look, "skin");
  const hair = colour(look, "hairColour");
  const tips = choiceOf<ColourChoice>(look, "hairTips").hex || hair;
  const mid = choiceOf<ColourChoice>(look, "hairMid").hex || hair;
  const top = colour(look, "topColour");
  const accent = colour(look, "accentColour");
  const lip = p<MouthP>(look, "mouth").lip;
  const woman = look.body === "f";
  const glasses = p<GlassesP | null>(look, "glasses");
  const topP = p<TopP>(look, "top");
  const shiny = topP.fabric === "leather" ? 0.75 : topP.fabric === "nylon" ? 0.6 : 0.4;
  const r = (hex: string, o?: Parameters<typeof ramp>[2]) => ramp(hex, light, o);
  const skinTones = skinRamp(skin.hex, skin.shade, light);
  const lips = lip ?? mix(skin.hex, woman ? "#d43a4e" : "#a8503f", woman ? 0.4 : 0.2);
  const inner = topP.inner ?? (topP.extras?.includes("innerAccent") || topP.extras?.includes("sleevesInner") ? accent : "#f1eee8");
  return {
    [M.skin]: skinTones,
    [M.lip]: r(lips, { shine: 0.5, contrast: lip ? 1 : woman ? 0.62 : 1 }),
    [M.white]: [rgb("#4a3550"), rgb("#8f86a8"), rgb("#c9c4dc"), rgb("#fbf9f8"), rgb("#ffffff"), rgb("#ffffff")],
    [M.iris]: r(colour(look, "eyeColour"), { contrast: 1.15, shine: 0.6 }),
    [M.pupil]: r("#241a28"),
    [M.brow]: r(mix(hair, "#2a1a22", 0.42)),
    [M.hair]: hairRamp(hair, light),
    [M.tips]: hairRamp(tips, light),
    [M.mid]: hairRamp(mid, light),
    [M.beard]: r(mix(hair, "#2a1a20", 0.12)),
    [M.top]: r(top, { shine: shiny }),
    [M.accent]: r(accent, { shine: shiny }),
    [M.inner]: r(inner),
    [M.bottom]: r(colour(look, "bottomColour")),
    [M.shoe]: r(colour(look, "shoeColour"), { shine: 0.6 }),
    [M.sole]: r("#efeae2"),
    [M.hat]: r(colour(look, "hatColour")),
    [M.trim]: r(mix(colour(look, "hatColour"), "#ffffff", 0.62)),
    [M.metal]: r("#d9b352", { shine: 0.85, contrast: 1.1 }),
    [M.frame]: r(glasses?.frame ?? "#2b2230", { shine: 0.6 }),
    [M.lens]: r(glasses?.lens ?? "#dff0f6", { shine: 0.6 }),
    [M.blush]: ((): Ramp => {
      const t = mixC(skinTones[3], rgb("#ec5a60"), 0.24);
      return [t, mixC(t, skinTones[1], 0.4), mixC(t, rgb("#d8484f"), 0.24), t, mixC(t, skinTones[3], 0.5), t];
    })(),
    [M.mark]: ((): Ramp => {
      const f = mixC(skinTones[3], rgb("#9a4a26"), 0.42);
      return [mixC(f, rgb("#3a1c1c"), 0.6), mixC(f, rgb("#3a1c1c"), 0.5), mixC(f, rgb("#3a1c1c"), 0.25), f, f, f];
    })(),
    [M.shorn]: ((): Ramp => {
      const c = rgb(hair);
      const s = skinTones;
      return [mixC(s[0], c, 0.5), mixC(s[1], c, 0.62), mixC(s[2], c, 0.56), mixC(s[3], c, 0.42), mixC(s[3], c, 0.24), s[3]];
    })(),
    [M.mouth]: r("#6e2434"),
    [M.tongue]: r("#e2707c"),
    [M.leather]: r("#8a5a38"),
    [M.glow]: [rgb("#0f7f92"), rgb("#19b4c4"), rgb("#2ad8e2"), rgb("#6ff4f2"), rgb("#c4fffb"), rgb("#ffffff")],
    [M.petal]: r("#f27a9c"),
    [M.leaf]: r("#5e9c56"),
    [M.pale]: r("#ecd0ae"),
    [M.fur]: r("#e9ddc8"),
    [M.sock]: r("#e9e6e0"),
    [M.ink]: [rgb(mix(hair, "#1c1018", 0.82)), rgb("#33222e"), rgb("#43303c"), rgb("#4a3642"), rgb("#6a5562"), rgb("#ffffff")],
    [M.denimThread]: r("#d9a55e"),
    [M.jewel]: r("#f4eee6", { shine: 0.9 }),
  };
}

/** Everything about a look the drawing needs. */
interface Person {
  g: Art;
  R: Rig;
  fit: Outfit;
}

/** Draw a look on a board: materials and tones, not yet coloured. */
function draw(look: Look, view: ViewName, quality: Quality): Person {
  const sex = look.body as Sex;
  const whole = p<PoseP>(look, "pose");
  // a raised arm would be cut off by a portrait's edge, so there it hangs
  const pose = view === "full" ? whole : { ...whole, arms: whole.arms.map((a) => (a.raised ? { up: 9, fore: 0, hand: "relaxed" } : a)) as unknown as PoseP["arms"] };
  const build = p<BuildP>(look, "build");
  const shape = { height: build.height ?? 1, head: build.head ?? 1, shoulders: p<ShouldersP>(look, "shoulders"), chest: p<ChestP>(look, "chest"), waist: p<WaistP>(look, "waist"), arms: p<ArmsP>(look, "arms"), legs: p<LegsP>(look, "legs") };
  const R = makeRig(sex, shape, pose, p<AngleP>(look, "angle"));
  let v = VIEWS[view];
  const hat = p<HatP>(look, "hat");
  if (view === "portrait") {
    const crown = R.H(0, 0);
    const mid = R.H(0, 60);
    v = { ...v, x: (mid[0] * 2 + 100) / 3 - v.w / 2, y: crown[1] - (["wizard", "witch", "tophat", "chef"].includes(hat.kind) ? 30 : 17.5) };
  }
  const g = new Art(v, FINENESS[view][quality]);
  const F = makeFace(g, R);
  const fit = makeOutfit(look, R);
  const at = hatFit(hat.kind, R);
  const hair = makeHair(g, R, F, p<HairP>(look, "hair"), { tips: choiceOf<ColourChoice>(look, "hairTips").hex !== "", mid: choiceOf<ColourChoice>(look, "hairMid").hex ? p<HairBandP>(look, "hairBand").band : null, hatLine: at.line, tieMat: M.hat });
  const jewel = p<JewelP>(look, "jewellery");
  const full = view === "full";

  drawHatBack(g, R, F, hat.kind);
  hair.back();
  drawTopBack(g, R, fit);
  for (const arm of R.arms)
    if (!arm.front) {
      drawArm(g, R, arm);
      sleeve(g, R, fit, arm);
      drawWrist(g, R, arm, jewel, fit);
    }
  if (full) {
    for (const leg of [...R.legs].sort((a, b) => +a.front - +b.front)) {
      drawLeg(g, R, leg);
      drawFoot(g, R, leg, p<ShoeP>(look, "shoes").kind === "heels");
      drawShoe(g, R, leg, p<ShoeP>(look, "shoes"), "under");
    }
  }
  drawTrunk(g, R);
  neckShadow(g, R, F.outline);
  if (full) {
    // tall boots go over trousers but under a skirt
    const skirt = p<BottomP>(look, "bottom").kind === "skirt";
    const boots = () => R.legs.forEach((leg) => drawShoe(g, R, leg, p<ShoeP>(look, "shoes"), "over"));
    if (skirt) boots();
    drawBottom(g, R, fit, p<BottomP>(look, "bottom"));
    if (!skirt) boots();
  }
  drawTop(g, R, fit);
  if (full && fit.p.extras?.includes("tuck")) drawWaistband(g, R, fit);
  drawNeckwear(g, R, jewel, "under");
  // raised arms go over everything, and arms held in front come out from under a cloak
  const cloak = p<TopP>(look, "top").extras?.some((x) => x === "cape") ?? false;
  const last = R.arms.filter((a) => a.front && (a.raised || (cloak && Math.abs(a.joints[2][0] - R.T(0, a.joints[2][1])[0]) < R.shoulderX && a.joints[2][1] < R.m.waist)));
  for (const arm of R.arms)
    if (arm.front && !last.includes(arm)) {
      const under = arm.hand === "pocket" || R.sex === "f" ? g.copy() : null;
      drawArm(g, R, arm);
      sleeve(g, R, fit, arm);
      // a woman's chest is in front of her upper arms
      if (under && R.sex === "f") chestInFront(g, R, fit, arm, under);
      drawWrist(g, R, arm, jewel, fit);
      if (under && arm.hand === "pocket") intoPocket(g, arm, under);
    }
  drawCape(g, R, fit);
  const before = g.copy();
  const head = drawHead(g, R, F);
  drawMarks(g, R, F, p<FaceP>(look, "face"));
  drawNose(g, R, F);
  drawMouth(g, R, F, p<MouthP>(look, "mouth"));
  drawBeard(g, R, F, p<BeardP>(look, "facialHair"), head);
  drawEyes(g, R, F, p<EyeP>(look, "eyes"));
  const glasses = p<GlassesP | null>(look, "glasses");
  if (glasses) drawGlasses(g, R, F, glasses);
  drawNeckwear(g, R, jewel, "over");
  hair.front(before);
  drawEarrings(g, R, F, jewel);
  drawHat(g, R, F, hat.kind, hair.tieAt);
  for (const arm of last) {
    const under = R.sex === "f" ? g.copy() : null;
    drawArm(g, R, arm);
    sleeve(g, R, fit, arm);
    if (under) chestInFront(g, R, fit, arm, under);
    drawWrist(g, R, arm, jewel, fit);
  }
  tidy(g);
  closeSlits(g, R.m.waist);
  closePinholes(g);
  // (a cable knit and tight coils are made of small marks, so they're left alone)
  const coils = p<HairP>(look, "hair").texture;
  smoothTones(g, [M.skin, M.bottom, M.inner, M.shoe, ...(p<TopP>(look, "top").pattern === "cable" ? [] : [M.top, M.accent]), ...(coils === "coily" || coils === "locs" ? [] : [M.hair, M.tips, M.mid])]);
  return { g, R, fit };
}

/** Rub out specks: a few pixels that touch nothing else (the end of a hidden ear, a hat's far edge). */
function tidy(g: Art) {
  const { w, h, mat } = g;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (!mat[i] || seen[i]) continue;
    const part: number[] = [];
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop() as number;
      part.push(j);
      const x = j % w;
      for (const d of [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1]) {
        const n = j + d;
        if (n < 0 || n >= w * h || seen[n] || !mat[n] || Math.abs((n % w) - x) > 1) continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    if (part.length < 14) for (const j of part) mat[j] = 0;
  }
}

/** Close the slits where skin shows through between a top and its sleeves: small patches of skin with nothing but cloth round them. */
function closeSlits(g: Art, below: number) {
  const { w, h, mat, tone, tex } = g;
  const most = 24 * g.S * g.S;
  const cloth: number[] = [M.top, M.accent, M.inner];
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || mat[i] !== M.skin || g.dy(Math.floor(i / w)) > below) continue;
    const part: number[] = [];
    const round = new Map<number, number>();
    let only = true;
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop() as number;
      part.push(j);
      for (const n of [j - 1, j + 1, j - w, j + w]) {
        if (n < 0 || n >= w * h) continue;
        if (mat[n] === M.skin) {
          if (!seen[n]) {
            seen[n] = 1;
            stack.push(n);
          }
        } else if (cloth.includes(mat[n])) round.set(mat[n], (round.get(mat[n]) ?? 0) + 1);
        else only = false;
      }
    }
    if (!only || part.length > most || !round.size) continue;
    const to = [...round].sort((a, b) => b[1] - a[1])[0][0];
    for (const j of part) {
      mat[j] = to;
      tone[j] = SHADE;
      tex[j] = 0;
    }
  }
}

/** Fill the pinholes you'd see through where two outlines almost meet (an arm and the side it rests on, the tops of two legs). */
function closePinholes(g: Art) {
  const { w, h, mat, tone, tex } = g;
  const most = 8 * g.S * g.S;
  const seen = new Uint8Array(w * h);
  // everything you can reach from the edge of the picture is outside
  const out = new Int32Array(w * h);
  let n = 0;
  const reach = (i: number) => {
    if (seen[i] || mat[i]) return;
    seen[i] = 1;
    out[n++] = i;
  };
  for (let x = 0; x < w; x++) {
    reach(x);
    reach(w * (h - 1) + x);
  }
  for (let y = 0; y < h; y++) {
    reach(y * w);
    reach(y * w + w - 1);
  }
  for (let k = 0; k < n; k++) {
    const i = out[k];
    const x = i % w;
    if (x > 0) reach(i - 1);
    if (x < w - 1) reach(i + 1);
    if (i >= w) reach(i - w);
    if (i < w * (h - 1)) reach(i + w);
  }
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || mat[i]) continue;
    const gap = [i];
    const round = new Map<number, number>();
    seen[i] = 1;
    for (let k = 0; k < gap.length; k++) {
      const j = gap[k];
      for (const n of [j - 1, j + 1, j - w, j + w]) {
        if (mat[n]) round.set(mat[n], (round.get(mat[n]) ?? 0) + 1);
        else if (!seen[n]) {
          seen[n] = 1;
          gap.push(n);
        }
      }
    }
    // (the ring of an earring is meant to be open)
    const metal = round.get(M.metal) ?? 0;
    if (gap.length > most || (gap.length > most / 8 && metal * 2 > [...round.values()].reduce((x, y) => x + y, 0))) continue;
    // (one that's as broad as it's long is a real gap, in the crook of an arm: that stays open, or if it's tiny it's in shade)
    const all = new Set(gap);
    const broad = gap.some((j) => [1, 2].every((a) => all.has(j + a) && all.has(j + a * w) && all.has(j + a * w + a)));
    if (broad && gap.length > 24) continue;
    const to = [...round].sort((a, b) => b[1] - a[1])[0][0];
    for (const j of gap) {
      mat[j] = to;
      tone[j] = broad ? SHADE : LINE;
      tex[j] = 0;
    }
  }
}

/** Smooth out the crumbs of shade and light that are left where shapes only just overlap: a few pixels of another tone in the middle of one material. */
function smoothTones(g: Art, mats: readonly number[]) {
  const { w, h, mat, tone } = g;
  const least = g.S > 1.7 ? 5 : 2;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !mats.includes(mat[i]) || tone[i] === LINE) continue;
    const part: number[] = [];
    const round = new Map<number, number>();
    let alone = true;
    seen[i] = 1;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop() as number;
      part.push(j);
      // (a thin slanting line hangs together by its corners)
      if (tone[i] === DEEP)
        for (const n of [j - w - 1, j - w + 1, j + w - 1, j + w + 1])
          if (n >= 0 && n < w * h && !seen[n] && mat[n] === mat[i] && tone[n] === DEEP) {
            seen[n] = 1;
            stack.push(n);
          }
      for (const n of [j - 1, j + 1, j - w, j + w]) {
        if (n < 0 || n >= w * h) continue;
        if (mat[n] === mat[i] && tone[n] === tone[i]) {
          if (!seen[n]) {
            seen[n] = 1;
            stack.push(n);
          }
        } else if (mat[n] !== mat[i]) alone = false;
        else if (tone[n] !== LINE) round.set(tone[n], (round.get(tone[n]) ?? 0) + 1);
      }
    }
    if (!alone || part.length > least || !round.size) continue;
    const to = [...round].sort((a, b) => b[1] - a[1])[0][0];
    for (const j of part) tone[j] = to;
  }
}

/** Colour a drawing: each pixel's tone, its texture, a heavier line round the outside, and the light's edge. */
function colourIn(g: Art, look: Look, grey: boolean): Raster {
  const ramps = personRamps(look);
  const light = LIGHTS[choiceOf<LightChoice>(look, "light").light] ?? LIGHTS.day;
  const data = new Uint8ClampedArray(g.w * g.h * 4);
  const { w, h, mat, tone, tex } = g;
  const rim = light.rim ? rgb(light.rim) : null;
  const rim2 = light.rim2 ? rgb(light.rim2) : null;
  const empty = (x: number, y: number) => x < 0 || y < 0 || x >= w || (y < h && mat[y * w + x] === 0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const m = mat[i];
      if (!m) continue;
      const r = ramps[m];
      const t = tone[i];
      let c: RGB = r[t];
      const v = tex[i];
      if (v && t !== LINE) c = mixC(c, v < 0 ? r[Math.max(1, t - 1)] : r[Math.min(5, t + 1)], Math.abs(v) / 100);
      if (t === LINE) {
        // (a lighter line where the light falls, a heavier one on the far side)
        if (empty(x + 1, y) || empty(x, y + 1)) c = mixC(c, [30, 16, 38], 0.46);
        else if (empty(x - 1, y) || empty(x, y - 1)) c = mixC(c, [30, 16, 38], 0.12);
      } else if (rim || rim2) {
        const n = g.lw + 1;
        if (rim && (empty(x + n, y) || empty(x + n, y - 1))) c = mixC(c, rim, 0.72);
        else if (rim2 && empty(x - n, y)) c = mixC(c, rim2, 0.62);
      }
      if (grey) {
        const l = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
        const q = 150 + l * 0.36;
        c = [q, q, q + 6];
      }
      const o = i * 4;
      data[o] = c[0];
      data[o + 1] = c[1];
      data[o + 2] = c[2];
      data[o + 3] = 255;
    }
  return { w, h, data };
}

const RASTERS = new Map<string, Raster>();
/** How much of them is kept: the oldest go first. */
const KEEP_BYTES = 48e6;
let keptBytes = 0;
const rasterKey = (look: Look, view: ViewName, quality: Quality, grey: boolean) => `${lookKey(look)}/${view}/${quality}/${grey ? 1 : 0}`;

/** Whether a picture has been made already (so showing it takes no time). */
export const hasRaster = (look: Look, view: ViewName, quality: Quality, grey = false) => RASTERS.has(rasterKey(look, view, quality, grey));

/** A person's picture, made once and kept. */
export function personRaster(look: Look, view: ViewName = "full", quality: Quality = "high", grey = false): Raster {
  const key = rasterKey(look, view, quality, grey);
  const kept = RASTERS.get(key);
  if (kept) return kept;
  const r = colourIn(draw(look, view, quality).g, look, grey);
  for (const [old, o] of RASTERS) {
    if (keptBytes + r.data.length <= KEEP_BYTES) break;
    RASTERS.delete(old);
    keptBytes -= o.data.length;
  }
  RASTERS.set(key, r);
  keptBytes += r.data.length;
  return r;
}

/** Which materials a picture uses (for the tests: each must have its colours). */
export function personMaterials(look: Look, view: ViewName = "full", quality: Quality = "low"): { w: number; h: number; used: number[] } {
  const { g } = draw(look, view, quality);
  return { w: g.w, h: g.h, used: [...new Set(g.mat)].filter((m) => m !== 0) };
}

/** The size of the tiny version the films use. */
export const SMALL = { w: 29, h: 53 } as const;

const SMALLS = new Map<string, { art: Sprite; palette: Record<string, string> }>();
const CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&()*+,-/:;<=>?@[]^_{|}~";

/** A person tiny, for the films: the picture shrunk, its colours gathered into a small palette. */
export function personSmall(look: Look, grey = false): { art: Sprite; palette: Record<string, string> } {
  const key = `${lookKey(look)}/${grey ? 1 : 0}`;
  const kept = SMALLS.get(key);
  if (kept) return kept;
  const r = personRaster(look, "full", "mid", grey);
  const cells: (RGB | null)[] = [];
  const fx = r.w / SMALL.w;
  const fy = r.h / SMALL.h;
  for (let y = 0; y < SMALL.h; y++)
    for (let x = 0; x < SMALL.w; x++) {
      let n = 0;
      let all = 0;
      const s = [0, 0, 0];
      for (let v = Math.floor(y * fy); v < Math.floor((y + 1) * fy); v++)
        for (let u = Math.floor(x * fx); u < Math.floor((x + 1) * fx); u++) {
          all++;
          const o = (v * r.w + u) * 4;
          if (!r.data[o + 3]) continue;
          n++;
          for (let c = 0; c < 3; c++) s[c] += r.data[o + c];
        }
      cells.push(n * 2 >= all ? [s[0] / n, s[1] / n, s[2] / n] : null);
    }
  // gather near colours together, so there are few enough for a sprite
  const palette: RGB[] = [];
  let near = 14;
  const pick = (): number[] => {
    palette.length = 0;
    return cells.map((c) => {
      if (!c) return -1;
      const i = palette.findIndex((q) => Math.abs(q[0] - c[0]) + Math.abs(q[1] - c[1]) + Math.abs(q[2] - c[2]) < near);
      if (i >= 0) return i;
      palette.push(c);
      return palette.length - 1;
    });
  };
  let ids = pick();
  while (palette.length > CHARS.length) {
    near += 8;
    ids = pick();
  }
  const art: string[] = [];
  for (let y = 0; y < SMALL.h; y++) art.push(ids.slice(y * SMALL.w, (y + 1) * SMALL.w).map((i) => (i < 0 ? "." : CHARS[i])).join(""));
  const out = { art: sprite(art), palette: Object.fromEntries(palette.map((c, i) => [CHARS[i], `rgb(${c.map((v) => Math.round(v)).join(",")})`])) };
  SMALLS.set(key, out);
  return out;
}

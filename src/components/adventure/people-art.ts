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
  bottomOf,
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
  type TurnP,
} from "@/lib/adventure/looks";
import { headFor, MOTION, stanceOf, stillStance, type MotionId, type Stance, type StillId } from "@/lib/adventure/motions";
import type { ArmsP, BuildP, ChestP, LegsP, ShouldersP, WaistP } from "@/lib/adventure/shapes";
import { Art, DEEP, LINE, SHADE, type View } from "./people/canvas";
import { LIGHTS, mix, mixC, ramp, rgb, skinRamp, type RGB, type Ramp, hairRamp } from "./people/colours";
import { M, drawArm, drawLeg, drawTrunk, neckShadow } from "./people/body";
import { drawBeard, drawEyes, drawHead, drawHeadBack, drawMarks, drawMouth, drawNose, makeFace, type Face } from "./people/face";
import { makeHair } from "./people/hair";
import { folded, makeRig, type Leg, type Rig } from "./people/rig";
import { drawBottom, drawCape, drawCloak, drawHoodDown, drawSeat, drawStraps, drawWaistband, chestInFront, drawTop, drawTopBack, intoPocket, makeOutfit, sideStrap, sleeve, type Outfit } from "./people/clothes";
import { drawShoe, shoeLift } from "./people/shoes";
import { drawGlasses, drawEarrings, drawNeckwear, drawWrist } from "./people/extras";
import { coversHair, drawHat, drawHatBack, hatFit, isTallHat } from "./people/hats";
import { propShapes, type PropShape } from "./people/props";

export { mix };
export type { View };
export type ViewName = "full" | "portrait";

/** The two pictures: all of someone, and from the chest up, with about as many pixels. A portrait's place is set by where the head is. */
export const VIEWS: Record<ViewName, View> = {
  full: { x: 0, y: 0, w: 200, h: 374, scale: 2 },
  portrait: { x: 49, y: 24, w: 102, h: 102, scale: 2.676 },
};
/** Someone moving: the same as the full body, with room for arms and legs that reach out. */
export const MOVING: View = { x: -80, y: -34, w: 360, h: 444, scale: 2 };

/** How finely a picture is drawn: every pixel, about half, or small, for small places. */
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
  const woman = look.body === "f";
  const glasses = p<GlassesP | null>(look, "glasses");
  const topP = p<TopP>(look, "top");
  const shiny = topP.fabric === "leather" ? 0.75 : topP.fabric === "nylon" ? 0.6 : 0.4;
  const r = (hex: string, o?: Parameters<typeof ramp>[2]) => ramp(hex, light, o);
  const skinTones = skinRamp(skin.hex, skin.shade, light);
  const lips = mix(skin.hex, woman ? "#d43a4e" : "#a8503f", woman ? 0.4 : 0.2);
  const inner = topP.inner ?? (topP.extras?.includes("innerAccent") || topP.extras?.includes("sleevesInner") ? accent : "#f1eee8");
  return {
    [M.skin]: skinTones,
    [M.lip]: r(lips, { shine: 0.5, contrast: woman ? 0.62 : 1 }),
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
    // (in one piece with the top, the legs are its colour)
    [M.bottom]: topP.legs ? r(top, { shine: shiny }) : r(colour(look, "bottomColour")),
    [M.shoe]: r(colour(look, "shoeColour"), { shine: 0.6 }),
    [M.sole]: r("#efeae2"),
    [M.gum]: r("#cfa06a"),
    [M.straw]: r("#dcbd86"),
    [M.wood]: r("#94633c"),
    [M.hat]: r(colour(look, "hatColour")),
    [M.trim]: r(mix(colour(look, "hatColour"), "#ffffff", 0.62)),
    [M.metal]: r("#d9b352", { shine: 0.85, contrast: 1.1 }),
    [M.frame]: r(glasses?.frame ?? "#2b2230", { shine: 0.6 }),
    [M.lens]: r(glasses?.lens ?? "#dff0f6", { shine: 0.6 }),
    [M.blush]: ((): Ramp => {
      const t = mixC(skinTones[3], rgb("#ec5a60"), 0.24);
      return [t, mixC(t, skinTones[1], 0.4), mixC(t, rgb("#d8484f"), 0.24), t, mixC(t, skinTones[3], 0.5), t];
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

/** Someone's skeleton, in their pose or as a motion has them. */
function rigOf(look: Look, view: ViewName, stance?: Stance): Rig {
  const sex = look.body as Sex;
  const whole = p<PoseP>(look, "pose");
  const turn = p<TurnP>(look, "turn");
  // (a portrait always shows their face)
  const most = view === "full" ? 180 : 56;
  const own = whole.still ? stillStance(whole.still as StillId, {}).body : whole.body;
  const asked = turn.body ?? own;
  const body = asked === undefined ? undefined : Math.abs(asked) > 160 && most < 180 ? 0 : Math.min(most, Math.max(-most, asked));
  // a raised arm would be cut off by a portrait's edge, so there it hangs
  const still: PoseP = {
    ...whole,
    ...(body === undefined ? {} : { body, twist: turn.body === undefined ? whole.twist : turn.twist }),
    ...(view === "full" ? {} : { arms: whole.arms.map((a) => (a.raised ? { up: 9, fore: 0, hand: "relaxed" } : a)) as unknown as PoseP["arms"] }),
  };
  const pose: PoseP = stance ? { shoulders: stance.shoulders, hips: stance.hips, leanX: stance.lean, arms: [HANG, HANG], legs: [{ up: 0, low: 0 }, { up: 0, low: 0 }] } : still;
  const facing = p<AngleP>(look, "angle");
  const angle: AngleP & { over?: boolean } = stance ? { yaw: stance.headYaw, pitch: stance.pitch, roll: stance.roll } : body ? { ...facing, ...headFor(body, facing.yaw ?? 0) } : facing;
  const build = p<BuildP>(look, "build");
  const shape = { height: build.height ?? 1, head: build.head ?? 1, shoulders: p<ShouldersP>(look, "shoulders"), chest: p<ChestP>(look, "chest"), waist: p<WaistP>(look, "waist"), arms: p<ArmsP>(look, "arms"), legs: p<LegsP>(look, "legs") };
  return makeRig(sex, shape, pose, angle, stance, shoeLift(p<ShoeP>(look, "shoes")));
}
const HANG = { up: 0, fore: 0, hand: "relaxed" } as const;

/** Whether something worn on the legs hangs over tall boots, rather than being tucked into them. */
const hidesBoots = (b: BottomP) => b.kind === "skirt" || (b.kind === "trousers" && ["wide", "flare", "culottes", "suit", "straight", "rolled", "flareleg", "barrel", "palazzo", "carpenter", "insulated", "slouchy"].includes(b.cut ?? ""));

/** The picture moved, and if need be seen from a little further away, so that arms up high and long steps are all in it. */
function roomFor(R: Rig, v: View): View {
  const [x0, x1, y0, y1] = [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([s, k]) => {
    const ends = [
      // (hands and feet reach on past the wrists and ankles)
      ...R.arms.map(({ joints: [, b, c] }) => { const d = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; return [0, 1].map((i) => c[i] + ((c[i] - b[i]) / d) * 25 - s * 6); }),
      ...R.arms.map((a) => a.joints[1].map((q) => q - s * 9)),
      ...R.legs.map((l) => [l.joints[2][0] - s * (l.foot > 0.4 ? 29 : 15), l.joints[2][1] + 20]),
      ...R.legs.map((l) => l.joints[1].map((q) => q - s * 15)),
    ];
    return s * Math.min(...ends.map((q) => s * q[k]));
  });
  const edge = 4;
  const k = Math.max(1, (x1 - x0 + edge * 2) / v.w, (Math.max(y1, v.y + v.h - 8) - y0 + edge * 1.5) / v.h);
  const [w, h] = [v.w * k, v.h * k];
  // (no further than it has to go)
  const fit = (at: number, size: number, a: number, b: number) => Math.min(Math.max(at, b + edge - size), a - edge);
  return { x: fit(v.x - (w - v.w) / 2, w, x0, x1), y: Math.min(Math.max(v.y + v.h, y1 + edge / 2) - h, y0 - edge), w, h, scale: v.scale / k };
}

/** Hair tied up high goes lower under a hat. */
const LOWER: Partial<Record<NonNullable<HairP["tie"]>, HairP["tie"]>> = { ponyHigh: "ponyLow", ponySide: "ponyLow", bunTop: "bunLow", topKnot: "bunLow", spaceBuns: "twinLow", twin: "twinLow" };
/** Their hair, as it is with what they have on their head. */
function hairOf(look: Look): HairP {
  const hat = p<HatP>(look, "hat").kind;
  const hair = p<HairP>(look, "hair");
  if (coversHair(hat)) return { crown: "bald" };
  return hatFit(hat).line !== null && hair.tie ? { ...hair, tie: LOWER[hair.tie] ?? hair.tie } : hair;
}

/** A bare leg and what's on its foot. A foot behind its own knee is drawn first. */
function legAndShoe(g: Art, R: Rig, leg: Leg, shoe: ShoeP) {
  const behind = folded(leg);
  if (behind) for (const pass of ["under", "over"] as const) drawShoe(g, R, leg, shoe, pass);
  drawLeg(g, R, leg);
  if (!behind) drawShoe(g, R, leg, shoe, "under");
}

/** Draw a look on a board: materials and tones, not yet coloured. */
function draw(look: Look, view: ViewName, quality: Quality, moving?: Stance): Person {
  const { still } = p<PoseP>(look, "pose");
  const stance = moving ?? (still && view === "full" ? stillStance(still as StillId, p<AngleP>(look, "angle"), p<TurnP>(look, "turn")) : undefined);
  const R = rigOf(look, view, stance);
  let v = moving ? MOVING : VIEWS[view];
  const hat = p<HatP>(look, "hat");
  if (view === "portrait") {
    const crown = R.H(0, 0);
    const mid = R.H(0, 60);
    v = { ...v, x: (mid[0] * 2 + 100) / 3 - v.w / 2, y: crown[1] - (isTallHat(hat.kind) ? 30 : 17.5) };
  }
  if (view === "full" && !moving) v = roomFor(R, v);
  if (R.rear) return drawFromBehind(look, R, v, view, quality, stance);
  const g = new Art(v, FINENESS[view][quality]);
  const F = makeFace(g, R);
  const fit = makeOutfit(look, R);
  const at = hatFit(hat.kind);
  const hair = makeHair(g, R, F, hairOf(look), { tips: choiceOf<ColourChoice>(look, "hairTips").hex !== "", mid: choiceOf<ColourChoice>(look, "hairMid").hex ? p<HairBandP>(look, "hairBand").band : null, hatLine: at.line, hatSide: at.side, tieMat: M.hat });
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
    for (const leg of [...R.legs].sort((a, b) => +a.front - +b.front)) legAndShoe(g, R, leg, p<ShoeP>(look, "shoes"));
  }
  drawTrunk(g, R);
  neckShadow(g, R, F.outline);
  if (full) {
    // tall boots go over trousers but under a skirt or wide trouser legs
    const skirt = hidesBoots(bottomOf(look));
    const boots = () => R.legs.forEach((leg) => folded(leg) || drawShoe(g, R, leg, p<ShoeP>(look, "shoes"), "over"));
    if (skirt) boots();
    drawBottom(g, R, fit, bottomOf(look));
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
      // (turned, the nearer arm is beside it)
      const chest = R.sex === "f" && !R.aside && !(R.turned > 0.5 && arm.side * R.turn < 0);
      const under = arm.hand === "pocket" || chest ? g.copy() : null;
      drawArm(g, R, arm);
      sleeve(g, R, fit, arm);
      // a woman's chest is in front of her upper arms
      if (under && chest) chestInFront(g, R, fit, arm, under);
      drawWrist(g, R, arm, jewel, fit);
      if (under && arm.hand === "pocket") intoPocket(g, R, arm, under);
    }
  sideStrap(g, R, fit);
  drawCape(g, R, fit);
  drawFace(g, R, F, look, hair, hat, jewel, stance?.shut ?? false);
  for (const arm of last) {
    const under = R.sex === "f" && !R.aside && !(R.turned > 0.5 && arm.side * R.turn < 0) ? g.copy() : null;
    drawArm(g, R, arm);
    sleeve(g, R, fit, arm);
    if (under) chestInFront(g, R, fit, arm, under);
    drawWrist(g, R, arm, jewel, fit);
  }
  finish(g, look, R);
  return { g, R, fit };
}

/** The head, with all that's on it. */
function drawFace(g: Art, R: Rig, F: Face, look: Look, hair: ReturnType<typeof makeHair>, hat: HatP, jewel: JewelP, shut: boolean) {
  const before = g.copy();
  const head = drawHead(g, R, F);
  drawMarks(g, R, F, p<FaceP>(look, "face"));
  drawNose(g, R, F);
  drawMouth(g, R, F, p<MouthP>(look, "mouth"));
  drawBeard(g, R, F, p<BeardP>(look, "facialHair"), head);
  drawEyes(g, R, F, shut ? { ...p<EyeP>(look, "eyes"), closed: true } : p<EyeP>(look, "eyes"));
  const glasses = p<GlassesP | null>(look, "glasses");
  if (glasses) drawGlasses(g, R, F, glasses);
  drawNeckwear(g, R, jewel, "over");
  hair.front(before);
  drawEarrings(g, R, F, jewel);
  drawHat(g, R, F, hat.kind, hair.tieAt);
}

/** The same person seen from behind: what's in front of them first, then the legs, the back of the clothes, the arms and the hair over it all. */
function drawFromBehind(look: Look, R: Rig, v: typeof MOVING, view: ViewName, quality: Quality, stance?: Stance): Person {
  const g = new Art(v, FINENESS[view][quality]);
  // (looking back over a shoulder, the head is seen as from the front)
  const H: Rig = R.over ? { ...R, rear: undefined } : R;
  const F = makeFace(g, H);
  const full = view === "full";
  const fit = makeOutfit(look, R);
  const hat = p<HatP>(look, "hat");
  const shoe = p<ShoeP>(look, "shoes");
  const bottom = bottomOf(look);
  const jewel = p<JewelP>(look, "jewellery");
  const locks = { tips: choiceOf<ColourChoice>(look, "hairTips").hex !== "", mid: choiceOf<ColourChoice>(look, "hairMid").hex ? p<HairBandP>(look, "hairBand").band : null, hatLine: hatFit(hat.kind).line, hatSide: hatFit(hat.kind).side, tieMat: M.hat };
  const hair = makeHair(g, H, F, hairOf(look), locks);
  const arm = (a: Rig["arms"][number]) => {
    drawArm(g, R, a);
    sleeve(g, R, fit, a);
    drawWrist(g, R, a, jewel, fit);
  };
  for (const a of R.arms) if (!a.front) arm(a);
  if (full) for (const leg of [...R.legs].sort((a, b) => +a.front - +b.front)) legAndShoe(g, R, leg, shoe);
  const boots = () => R.legs.forEach((leg) => folded(leg) || drawShoe(g, R, leg, shoe, "over"));
  // sitting in trousers, the legs are in front of them: behind the hips, seen from here
  const seat = R.seat && bottom.kind !== "skirt";
  if (seat) {
    boots();
    drawBottom(g, R, fit, bottom);
  }
  drawTrunk(g, R);
  if (seat) drawSeat(g, R, fit, bottom);
  else if (full) {
    const hidden = hidesBoots(bottom);
    if (hidden) boots();
    drawBottom(g, R, fit, bottom);
    if (!hidden) boots();
  }
  drawTop(g, R, fit);
  if (fit.p.extras?.includes("tuck")) drawWaistband(g, R, fit);
  if (p<TopP>(look, "top").extras?.includes("bib")) drawStraps(g, R, fit);
  if (fit.p.extras?.includes("cape")) drawCloak(g, R);
  const hooded = p<TopP>(look, "top").neck === "hood";
  for (const a of R.arms) if (a.front && !a.raised) arm(a);
  if (R.over) {
    if (hooded) drawHoodDown(g, R, fit);
    drawHatBack(g, H, F, hat.kind);
    // (the hair down their back is towards us, in the light)
    makeHair(g, R, F, hairOf(look), locks).rear();
    drawFace(g, H, F, look, hair, hat, jewel, stance?.shut ?? false);
  } else {
    drawHeadBack(g, R);
    // (long hair hangs over them)
    drawEarrings(g, R, F, jewel);
    if (hooded) drawHoodDown(g, R, fit);
    hair.rear();
    drawHat(g, R, F, hat.kind, hair.tieAt);
  }
  for (const a of R.arms) if (a.front && a.raised) arm(a);
  finish(g, look, R);
  return { g, R, fit };
}

/** Clean up the last crumbs of a drawing. */
function finish(g: Art, look: Look, R: Rig) {
  tidy(g);
  // (a sailor collar has a stripe of its own)
  closeSlits(g, R.m.waist, p<TopP>(look, "top").neck === "sailor" ? M.jewel : null);
  closePinholes(g);
  closeOutline(g);
  // (a cable knit and tight coils are made of small marks, so they're left alone)
  const coils = p<HairP>(look, "hair").texture;
  smoothTones(g, [M.skin, M.bottom, M.inner, M.shoe, ...(p<TopP>(look, "top").pattern === "cable" ? [] : [M.top, M.accent]), ...(coils === "coily" || coils === "locs" ? [] : [M.hair, M.tips, M.mid])]);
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

/** Where the edge of a body or of clothes has no line (a thigh lifted over the hips, a seat over bent legs), it gets one, as wide as the rest. */
function closeOutline(g: Art) {
  const { w, h, mat, tone, tex } = g;
  // (no crumbs of cloth hanging on by a corner)
  for (let k = 0; k < 2 * g.lw; k++) {
    const off: number[] = [];
    for (let i = w + 1; i < w * h - w - 1; i++) {
      if (mat[i] !== M.top && mat[i] !== M.inner) continue;
      let n = 0;
      for (const d of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (mat[i + d]) n++;
      if (n < 3) off.push(i);
    }
    if (!off.length) break;
    for (const i of off) mat[i] = 0;
  }
  const solid: readonly number[] = [M.skin, M.top, M.accent, M.inner, M.bottom];
  let edge: number[] = [];
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (solid.includes(mat[i]) && tone[i] !== LINE && (!mat[i - 1] || !mat[i + 1] || !mat[i - w] || !mat[i + w])) edge.push(i);
    }
  for (let k = Math.max(1, Math.round(g.lw)); k > 0 && edge.length; k--) {
    const next = new Set<number>();
    for (const i of edge) {
      tone[i] = LINE;
      tex[i] = 0;
    }
    if (k > 1) for (const i of edge) for (const n of [i - 1, i + 1, i - w, i + w]) if (mat[n] === mat[i] && tone[n] !== LINE) next.add(n);
    edge = [...next];
  }
}

/** Close the slits where skin shows through between a top and its sleeves: small patches of skin with nothing but cloth (and its `trim`) round them. */
function closeSlits(g: Art, below: number, trim: number | null) {
  const { w, h, mat, tone, tex } = g;
  const most = 24 * g.S * g.S;
  const cloth: number[] = [M.top, M.accent, M.inner];
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || mat[i] !== M.skin || g.dy(Math.floor(i / w)) > below) continue;
    const part: number[] = [];
    const round = new Map<number, number>();
    const tones = new Map<number, number>();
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
        } else if (cloth.includes(mat[n])) {
          round.set(mat[n], (round.get(mat[n]) ?? 0) + 1);
          if (tone[n] !== LINE) tones.set(tone[n], (tones.get(tone[n]) ?? 0) + 1);
        }
        else if (mat[n] !== trim) only = false;
      }
    }
    if (!only || part.length > most || !round.size) continue;
    const to = [...round].sort((a, b) => b[1] - a[1])[0][0];
    // (as light as what's round it, so it doesn't show as a mark)
    const as = [...tones].sort((a, b) => b[1] - a[1])[0]?.[0] ?? SHADE;
    for (const j of part) {
      mat[j] = to;
      tone[j] = as;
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
  const { w, h, mat, tone, tex } = g;
  const least = g.S > 1.7 ? 5 : 2;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !mats.includes(mat[i]) || tone[i] === LINE) continue;
    const part: number[] = [];
    const round = new Map<number, number>();
    const near = new Map<number, number>();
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
        else if (tone[n] !== LINE) {
          round.set(tone[n], (round.get(tone[n]) ?? 0) + 1);
          near.set(tone[n], tex[n]);
        }
      }
    }
    if (!alone || part.length > least || !round.size) continue;
    const to = [...round].sort((a, b) => b[1] - a[1])[0][0];
    for (const j of part) {
      tone[j] = to;
      // (so it's no hole in the soft shade round it)
      tex[j] = near.get(to) ?? 0;
    }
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
  keepAs(key, r);
  return r;
}
/** Keep a picture that was drawn elsewhere (by a worker). */
export const keepRaster = (look: Look, view: ViewName, quality: Quality, grey: boolean, r: Raster) => keepAs(rasterKey(look, view, quality, grey), r);

function keepAs(key: string, r: Raster) {
  if (RASTERS.has(key)) return;
  for (const [old, o] of RASTERS) {
    if (keptBytes + r.data.length <= KEEP_BYTES) break;
    RASTERS.delete(old);
    keptBytes -= o.data.length;
  }
  RASTERS.set(key, r);
  keptBytes += r.data.length;
}

/** A moment of a motion: its picture, and where the ground, the seat and the head are in it (pixels). */
export interface MotionRaster extends Raster {
  /** The ground under them, and the middle of the hips, across and down. */
  x: number;
  ground: number;
  /** The underside of the thighs: what they sit on. */
  seat: number;
  /** The top of the head and the chin. */
  crown: number;
  chin: number;
  /** Sitting with their back to us: the end of the lap, under the knees (the shins below it are behind the seat). */
  lap: readonly [number, number];
  /** Pixels for each unit of the drawing. */
  scale: number;
}

const MOVES = new Map<string, MotionRaster>();
/** How many moments are kept (the oldest go first). */
const KEEP_MOVES = 1200;

/**
 * Someone in the middle of a motion (src/lib/adventure/motions.ts), facing
 * one of five ways (the others are these in a mirror), with what they hold.
 * Made once and kept.
 */
export function personMotion(look: Look, id: MotionId, frame: number, facing: 0 | 1 | 2 | 3 | 4, quality: Quality = "low", grey = false): MotionRaster {
  const key = `${lookKey(look)}/${id}/${frame}/${facing}/${quality}/${grey ? 1 : 0}`;
  const kept = MOVES.get(key);
  if (kept) return kept;
  const stance = stanceOf(id, frame, facing);
  const { g, R } = draw(look, "full", quality, stance);
  const r = colourIn(g, look, grey);
  const prop = MOTION[id].prop;
  if (prop) for (const s of propShapes(R, prop)) stamp(g, r, s, stance.back);
  const [a, b] = R.legs;
  const hips: number = (a.joints[0][0] + b.joints[0][0]) / 2;
  const top = (a.joints[0][1] + b.joints[0][1]) / 2;
  const leg = R.legLen;
  // only the part with someone in it is kept
  let [x0, y0, x1, y1] = [r.w, r.h, 0, 0];
  for (let y = 0; y < r.h; y++)
    for (let x = 0; x < r.w; x++) {
      if (!r.data[(y * r.w + x) * 4 + 3]) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  const w = x1 - x0 + 1;
  const data = new Uint8ClampedArray(w * (y1 - y0 + 1) * 4);
  for (let y = y0; y <= y1; y++) data.set(r.data.subarray((y * r.w + x0) * 4, (y * r.w + x1 + 1) * 4), (y - y0) * w * 4);
  const px = (x: number) => (x - MOVING.x) * g.S - x0;
  const py = (y: number) => (y - MOVING.y) * g.S - y0;
  const knees = R.legs.map((l) => l.joints[1]);
  const out: MotionRaster = {
    data,
    w,
    h: y1 - y0 + 1,
    x: px(hips),
    ground: py(top + leg * (1 - stance.drop) + R.lift + 9),
    seat: py(top + 12),
    crown: py(R.H(0, -6)[1]),
    chin: py(R.H(0, 100)[1]),
    lap: [px(Math.max(knees[0][0], knees[1][0])), py(Math.max(knees[0][1], knees[1][1]) + 9)],
    scale: g.S,
  };
  if (MOVES.size >= KEEP_MOVES) MOVES.delete(MOVES.keys().next().value!);
  MOVES.set(key, out);
  return out;
}
/** Whether a moment has been drawn already. */
export const hasMotion = (look: Look, id: MotionId, frame: number, facing: number, quality: Quality = "low", grey = false) => MOVES.has(`${lookKey(look)}/${id}/${frame}/${facing}/${quality}/${grey ? 1 : 0}`);

/** Put something held on a coloured picture: behind whoever's there, if they have their back to us. */
function stamp(g: Art, r: Raster, s: PropShape, behind: boolean) {
  const m = s.w ? g.stroke(s.pts, s.w) : g.mask(s.pts);
  const c = rgb(s.c.slice(0, 7));
  const a = s.c.length > 7 ? parseInt(s.c.slice(7), 16) / 255 : 1;
  const line = mixC(c, [30, 16, 38], 0.62);
  const rim = s.bare || s.w ? null : g.rim(m, 1);
  m.each((_x, _y, i) => {
    const o = i * 4;
    if (behind && g.mat[i]) return;
    const q = rim?.d[i] ? line : c;
    const k = r.data[o + 3] ? a : 1;
    for (let j = 0; j < 3; j++) r.data[o + j] = r.data[o + j] * (1 - k) + q[j] * k;
    r.data[o + 3] = 255;
  });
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

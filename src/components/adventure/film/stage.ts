/**
 * The stage the story's films (films.ts) play on: a view of 640 × 320 pixels
 * onto a painted place (places.ts), in which people drawn by the people
 * engine walk, row, fish and cry, boats sail and fires burn. A film's shot
 * says, for any moment, where everyone is and what they're doing; the stage
 * draws that. Without a canvas it only notes what will be needed (so it can
 * be made ahead of time), and what's said.
 */
import { withBuild, type Look } from "@/lib/adventure/looks";
import { MOTION, seen, type Facing, type MotionId } from "@/lib/adventure/motions";
import { stampPerson, type PersonSprite } from "../lot/render";
import { personSprite, warmFrame } from "../person-sprites";
import type { Quality } from "../people-art";
import { clamp, hash, type Time } from "./paint";
import { HULL, type Job, type PropName } from "./paint-jobs";
import { painted, type Painted } from "./painted";
import { FLOOR, H, W, type PlaceId } from "./places";

export { FLOOR, H, W };
type Ctx = CanvasRenderingContext2D;

export interface Someone {
  /** Tells people apart who look the same. */
  key: string;
  look: Look | null;
}
export type Mood = "happy" | "laugh" | "sad" | "shock" | "calm" | "sleepy";

/** What someone's doing at a moment. */
export interface Act {
  /** Where they are across the place, and how far down their feet are (or, sitting, what they sit on). */
  x: number;
  y?: number;
  do: MotionId;
  /** Seconds since they started, or how far through it they are (0–1; it goes round). */
  t?: number;
  at?: number;
  face?: Facing;
  /** 1 is as drawn: about 145 pixels tall. */
  size?: number;
  mood?: Mood;
  /** Off the ground. */
  up?: number;
  /** A bandage on the sore foot; tears; no shadow. */
  sock?: boolean;
  tears?: boolean;
  bare?: boolean;
  /** Lit by a fire at this place across, this strongly. */
  fire?: readonly [x: number, k: number];
  /** How much of them shows (0–1). */
  show?: number;
}
/** Where parts of someone are in the view. */
export interface Marks {
  x: number;
  crown: number;
  hands: readonly [readonly [number, number], readonly [number, number]];
  face: readonly [number, number];
  ankle: readonly [number, number];
  size: number;
}
/** Something said (or a sound), above a point of the view. */
export interface Words {
  text: string;
  x: number;
  y: number;
  kind: "say" | "bang" | "zzz" | "hum";
  /** How much it shows, 0–1. */
  k: number;
}
/** A picture of a moment that will be needed. */
export interface Need {
  look: Look | null;
  id: MotionId;
  frame: number;
  facing: 0 | 1 | 2 | 3 | 4;
  quality: Quality;
}

/** The players' characters as the children they are in this chapter: the same faces and clothes on a small, plain build. */
export const asChild = (hero: Look): Look => ({ ...withBuild(hero, hero.body === "f" ? "f.petite" : "m.young"), ...(hero.body === "f" ? { chest: "f.slight" } : {}) });

const FACES: Record<Mood, Record<"f" | "m", Partial<Look>>> = {
  happy: { f: { mouth: "f.open" }, m: { mouth: "m.open" } },
  laugh: { f: { mouth: "f.laugh", eyes: "f.happy" }, m: { mouth: "m.laugh", eyes: "m.happy" } },
  sad: { f: { mouth: "f.pout" }, m: { mouth: "f.pout", eyes: "m.kind" } },
  shock: { f: { mouth: "f.o" }, m: { mouth: "m.o", eyes: "m.wide" } },
  calm: { f: { mouth: "f.calm" }, m: { mouth: "m.calm" } },
  sleepy: { f: { eyes: "f.sleepy", mouth: "f.calm" }, m: { eyes: "m.sleepy", mouth: "m.calm" } },
};
const moods = new Map<string, Look>();
function feeling(who: Someone, mood?: Mood): Look | null {
  if (!who.look || !mood) return who.look;
  const key = `${who.key}/${mood}`;
  const was = moods.get(key);
  if (was && was.top === who.look.top && was.hair === who.look.hair && was.skin === who.look.skin && was.topColour === who.look.topColour) return was;
  const look = { ...who.look, ...FACES[mood][who.look.body === "m" ? "m" : "f"] };
  moods.set(key, look);
  return look;
}

/** The light on people at a time of day: a colour their own are multiplied by. */
const TINT: Record<Time, string | null> = { day: null, morning: "#fff4e6", afternoon: "#ffecd2", sunset: "#f8cbb2", night: "#5f74b4", dawn: "#d8b0c8" };
const GLINT: Record<Time, string> = { day: "#ffffff", morning: "#fff6dc", afternoon: "#fff0c4", sunset: "#ffd890", night: "#a8bfe8", dawn: "#ffe6b0" };

let scratch: HTMLCanvasElement | null = null;

export class Stage {
  readonly words: Words[] = [];
  readonly needs: Need[] = [];
  readonly jobs: Job[] = [];
  /** Where the camera is. */
  cx = 0;
  cy = 0;
  place: Painted | null = null;
  time: Time = "day";
  constructor(readonly ctx: Ctx | null, /** Seconds, for what never stops: water, flames, clouds. */ public clock = 0) {}

  // --- Places ----------------------------------------------------------------------------

  /** Ask for something painted. */
  get(job: Job): Painted | null {
    if (!this.ctx) {
      this.jobs.push(job);
      return null;
    }
    return painted(job);
  }
  /** Set the scene, and draw what's behind everyone. `soft`: out of focus and larger, behind someone close to us. */
  enter(id: PlaceId, time: Time, cx: number, cy: number, soft = false) {
    this.time = time;
    this.place = this.get({ place: id, time });
    // (never past the edge of what's painted)
    this.cx = Math.round(this.place ? clamp(cx, 0, this.place.w - W) : cx);
    this.cy = Math.round(this.place ? clamp(cy, 0, this.place.h - H) : cy);
    this.layers(false, soft);
  }
  /** What's in front of everyone. */
  leave(soft = false) {
    if (!soft) this.layers(true);
  }
  private layers(front: boolean, soft = false) {
    const { ctx, place } = this;
    if (!ctx || !place) return;
    ctx.save();
    if (soft) {
      // (a little out of focus)
      ctx.translate(W / 2, H * 0.62);
      ctx.scale(1.7, 1.7);
      ctx.translate(-W / 2, -H * 0.62);
      ctx.imageSmoothingEnabled = true;
      ctx.filter = "blur(1.4px)";
    }
    place.layers.forEach((l, i) => {
      if (Boolean(l.front) !== front) return;
      const pic = l.pics[l.rate ? Math.floor(this.clock * l.rate) % l.pics.length : 0];
      let x = l.x - Math.round(this.cx * l.depth);
      if (l.drift) {
        const round = W + pic.width + 60;
        x = ((((l.x + this.clock * l.drift - this.cx * l.depth + pic.width) % round) + round) % round) - pic.width;
      }
      ctx.drawImage(pic, Math.round(x), l.y - Math.round(this.cy * l.depth));
      if (i === 0) this.stars();
    });
    ctx.restore();
  }
  private stars() {
    const { ctx, place } = this;
    if (!ctx || !place?.stars) return;
    place.stars.forEach(([x, y, k], i) => {
      const on = i % 4 ? 1 : 0.35 + 0.65 * Math.abs(Math.sin(this.clock * 1.4 + i));
      ctx.fillStyle = `rgba(255,248,220,${(0.35 + 0.6 * k) * on})`;
      ctx.fillRect(x, y, 1, 1);
      if (k > 0.86) {
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      }
    });
  }

  // --- People ---------------------------------------------------------------------------------

  person(who: Someone, act: Act): Marks {
    const { x, y = FLOOR, do: id, face = 0, size = 1, up = 0, show = 1 } = act;
    const m = MOTION[id];
    const at = act.at ?? (act.t ?? this.clock) / m.secs;
    const phase = ((at % 1) + 1) % 1;
    const look = feeling(who, act.mood);
    const sx = x - this.cx;
    const sy = y - this.cy - up;
    const close = size > 2.5 ? 3 : size > 1.1 ? 2 : 1;
    if (!this.ctx) {
      const f = seen(id, Math.min(m.frames - 1, Math.floor(phase * m.frames)), face);
      this.needs.push({ look, id, frame: f.frame, facing: f.facing, quality: size > 2.5 ? "high" : size > 1.1 ? "mid" : "low" });
    }
    const s = this.ctx ? personSprite(look, id, phase, face, who.key, close) : null;
    if (!s || !this.ctx) return { x: sx, crown: sy - (m.sits ? 86 : 142) * size, hands: [[sx, sy - 70 * size], [sx, sy - 70 * size]], face: [sx, sy - (m.sits ? 70 : 126) * size], ankle: [sx, sy], size };
    const row = m.sits ? s.seat : s.ground;
    const aside = ((s.whole?.aside ?? 0) / 2) * (s.mirror ? -1 : 1) * size;
    const lift = ((s.whole?.lift ?? 0) / 2) * size;
    const { ctx } = this;
    if (!act.bare && !m.sits && show > 0.5) this.shadow(sx + aside, y - this.cy + 1, 25 * size * (1 - Math.min(0.5, (up + lift) / 90)));
    ctx.save();
    ctx.globalAlpha = show;
    ctx.translate(Math.round(sx + aside), Math.round(sy));
    this.lit(ctx, s, row, size, act.fire ? [act.fire[0] - x, act.fire[1]] : null);
    ctx.restore();
    const spot = ([px, py]: readonly [number, number]) => [sx + aside + (s.mirror ? -1 : 1) * (px - s.x) * size, sy - lift + (py - row) * size] as const;
    const marks: Marks = { x: sx + aside, crown: sy - lift + (s.crown - row) * size, hands: [spot(s.hands[0]), spot(s.hands[1])], face: spot(s.face), ankle: spot(s.ankle), size };
    if (act.sock) this.sock(marks);
    if (act.tears) this.tears(marks, face === 0 || face === 4 ? 0 : s.mirror ? -1 : 1);
    return marks;
  }
  /** Someone's picture in the light of the scene, their feet (or seat) at 0, 0. */
  private lit(ctx: Ctx, s: PersonSprite, row: number, size: number, fire: readonly [number, number] | null) {
    const tint = TINT[this.time];
    ctx.imageSmoothingEnabled = size < 0.95 || (size > 1.05 && size !== 2 && size !== 4);
    ctx.imageSmoothingQuality = "high";
    if (!tint && !fire) {
      ctx.scale(s.mirror ? -size : size, size);
      stampPerson(ctx, s, row);
      return;
    }
    scratch ??= document.createElement("canvas");
    const [w, h] = [s.canvas.width, s.canvas.height];
    if (scratch.width < w || scratch.height < h) [scratch.width, scratch.height] = [Math.max(scratch.width, w), Math.max(scratch.height, h)];
    const g = scratch.getContext("2d");
    if (!g) return;
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, w + 1, h + 1);
    g.drawImage(s.canvas, 0, 0);
    if (tint) {
      g.globalCompositeOperation = "multiply";
      g.fillStyle = tint;
      g.fillRect(0, 0, w, h);
    }
    if (fire) {
      // warm on the side of the fire, in a few steps
      const from = fire[0] * (s.mirror ? -1 : 1) > 0;
      const glow = g.createLinearGradient(from ? w : 0, h * 0.8, from ? w * 0.15 : w * 0.85, h * 0.25);
      const k = fire[1];
      for (let i = 0; i <= 4; i++) {
        glow.addColorStop(i / 5, `rgba(255,150,64,${0.62 * k * (1 - i / 5)})`);
        glow.addColorStop(Math.min(1, (i + 0.98) / 5), `rgba(255,150,64,${0.62 * k * (1 - i / 5)})`);
      }
      g.globalCompositeOperation = "overlay";
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = "screen";
      g.globalAlpha = this.time === "night" ? 0.6 : 0.35;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = "destination-in";
    g.drawImage(s.canvas, 0, 0);
    ctx.scale(s.mirror ? -size : size, size);
    ctx.save();
    const { lift = 0, tilt = 0 } = s.whole ?? {};
    if (lift) ctx.translate(0, -lift / 2);
    if (tilt) {
      const hips = row - (s.seat - 6);
      ctx.translate(0, -hips);
      ctx.rotate((tilt * Math.PI) / 180);
      ctx.translate(0, hips);
    }
    ctx.drawImage(scratch, 0, 0, w, h, -s.x, -row, s.w, s.h);
    ctx.restore();
  }
  /** Someone asleep on their back on the ground, their head to the left (or the right), under a blanket. */
  sleeper(who: Someone, o: { x: number; y: number; right?: boolean; sock?: boolean; fire?: readonly [number, number]; blanket?: string }): Marks {
    const look = who.look;
    if (!this.ctx) {
      const f = seen("sleep", 0, 2);
      this.needs.push({ look, id: "sleep", frame: f.frame, facing: f.facing, quality: "low" });
    }
    const s = this.ctx ? personSprite(look, "sleep", 0, 2, who.key, 1) : null;
    const [sx, sy] = [o.x - this.cx, o.y - this.cy];
    const dir = o.right ? -1 : 1;
    const breath = Math.sin(this.clock * 1.7) * 0.9;
    const head: Marks = { x: sx - dir * 62, crown: sy - 30, hands: [[sx, sy], [sx, sy]], face: [sx - dir * 58, sy - 18], ankle: [sx + dir * 70, sy - 10], size: 1 };
    const { ctx } = this;
    if (!ctx || !s) return head;
    const long = s.ground - s.crown;
    this.shadow(sx, sy + 1, long * 0.52);
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(dir, 1);
    // a rolled jumper for a pillow
    ctx.fillStyle = this.colour("#8a5a78");
    ctx.beginPath();
    ctx.ellipse(-long / 2 + 12, -5, 19, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = this.colour("#a87492");
    ctx.beginPath();
    ctx.ellipse(-long / 2 + 10, -8, 15, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(long / 2, -13);
    ctx.rotate(-Math.PI / 2);
    this.lit(ctx, { ...s, mirror: false }, s.ground, 1, o.fire ? [1, o.fire[1]] : null);
    ctx.restore();
    // the blanket, over them to the shoulders
    const [a, b] = [-long / 2 + 44, long / 2 - (o.sock ? 13 : -6)];
    const body = [o.blanket ?? "#3f6fa8", "#e8d8b4"].map((c) => this.colour(c));
    const dark = this.colour("#1c1a30");
    for (let i = Math.round(a); i < b; i++) {
      const u = (i - a) / (b - a);
      const top = -(20 + 7 * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6 - 6 * u + breath * Math.max(0, 1 - Math.abs(u - 0.15) * 3) + (u > 0.9 ? -3 : 0));
      const y0 = Math.round(top);
      ctx.fillStyle = body[(Math.floor(i / 13) & 3) === 1 ? 1 : 0];
      ctx.fillRect(i, y0, 1, 1 - y0);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(i, y0 + 1, 1, 4);
      ctx.fillStyle = "rgba(20,14,50,0.24)";
      ctx.fillRect(i, y0 + Math.round((1 - y0) * 0.6), 1, 1 - y0 - Math.round((1 - y0) * 0.6));
      if ((i * 7) % 23 < 2) ctx.fillRect(i, y0 + 6, 1, 9);
      ctx.fillStyle = dark;
      ctx.fillRect(i, y0 - 1, 1, 1);
      ctx.fillRect(i, 1, 1, 1);
    }
    if (o.sock) {
      ctx.fillStyle = this.colour("#fbf6ec");
      ctx.fillRect(Math.round(b) - 1, -20, 13, 13);
      ctx.fillStyle = this.colour("#d6453a");
      ctx.fillRect(Math.round(b) + 2, -20, 2, 13);
      ctx.fillRect(Math.round(b) + 7, -20, 2, 13);
    }
    ctx.restore();
    return head;
  }
  private colour(hex: string): string {
    const tint = TINT[this.time];
    if (!tint) return hex;
    const [p, q] = [hex, tint].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
    return `rgb(${p.map((v, i) => Math.round((v * q[i]) / 255)).join(",")})`;
  }
  shadow(sx: number, sy: number, r: number) {
    const { ctx } = this;
    if (!ctx) return;
    ctx.fillStyle = this.time === "night" ? "rgba(4,8,24,0.4)" : "rgba(28,24,48,0.26)";
    for (let y = -4; y <= 4; y++) {
      const half = Math.round(r * Math.sqrt(1 - (y / 4.6) ** 2));
      ctx.fillRect(Math.round(sx) - half, Math.round(sy) + y, half * 2, 1);
    }
  }
  /** A striped sock tied round the sore foot. */
  private sock(m: Marks) {
    const k = m.size;
    this.icon([" ooooooo ", "owwwwwwwo", "orrrwwrro", "owwrrrwwo", "owwwwwwwo", "orrrwwrroo", "owwrrrwwowo", " oooooooowwo", "        ooo"], { o: "#33202e", w: "#fbf6ec", r: "#d6453a" }, m.ankle[0] - 4 * k, m.ankle[1] - 4 * k, k, true);
  }
  private tears(m: Marks, turned: -1 | 0 | 1) {
    const { ctx } = this;
    if (!ctx) return;
    const k = m.size;
    // (under each eye: closer together, and to one side, on a turned face)
    for (const [i, dx] of [[0, turned ? -3.6 : -4.6], [1, turned ? 3 : 4.6]] as const) {
      const u = (this.clock * 0.7 + i * 0.5) % 1;
      const x = Math.round(m.face[0] + (dx * (turned || 1) + turned * 0.4) * k);
      const top = m.face[1] - 0.5 * k;
      const y = Math.round(top + 7.5 * u * k);
      const w = Math.max(1, Math.round(k * 0.55));
      ctx.fillStyle = "rgba(150,214,255,0.5)";
      ctx.fillRect(x, Math.round(top), w, Math.max(1, y - Math.round(top)));
      // the drop: round below, a point above
      const r = Math.max(1, Math.round(k * 0.8));
      ctx.fillStyle = "#8fd0f8";
      ctx.fillRect(x - r + (w >> 1), y, 2 * r, 2 * r);
      if (k > 1) ctx.fillRect(x - (r >> 1) + (w >> 1), y - r, r, r);
      ctx.fillStyle = "#e8f8ff";
      ctx.fillRect(x - r + (w >> 1), y, r, r);
    }
  }

  // --- Things ------------------------------------------------------------------------------------

  /** One of a thing's pictures with its middle (and its foot) at a place. */
  thing(name: PropName, i: number, x: number, y: number, o: { size?: number; flip?: boolean; turn?: number; foot?: boolean; show?: number } = {}) {
    const p = this.get({ prop: name, time: this.time });
    const { ctx } = this;
    if (!ctx || !p) return;
    const pic = p.layers[0].pics[i];
    const { size = 1, flip, turn = 0, foot, show = 1 } = o;
    ctx.save();
    ctx.globalAlpha = clamp(show);
    ctx.translate(Math.round(x - this.cx), Math.round(y - this.cy));
    if (turn) ctx.rotate(turn);
    ctx.scale(flip ? -size : size, size);
    ctx.imageSmoothingEnabled = size < 1;
    ctx.drawImage(pic, -Math.round(pic.width / 2), foot ? -pic.height + 2 : -Math.round(pic.height / 2));
    ctx.restore();
  }
  /** A boat, its middle on the water at (x, y), sailing right (or left, `dir` −1), with whoever's aboard: `aboard` is given where a place along it is, how high the seats are, and how it's rocking. */
  boat(kind: "rook" | "gran", x: number, y: number, o: { dir?: 1 | -1; size?: number }, aboard?: (along: (d: number) => number, seat: number) => void) {
    const { dir = 1, size = 1 } = o;
    const p = this.get({ prop: kind, time: this.time });
    const at = HULL[kind];
    const rock = Math.round(Math.sin(this.clock * 1.6 + x * 0.01) * 2 * size);
    const { ctx } = this;
    const turn = [0, 1, 2, 1][Math.floor(this.clock * 1.5) % 4];
    const put = (i: number) => {
      if (!ctx || !p) return;
      ctx.save();
      ctx.translate(Math.round(x - this.cx), Math.round(y - this.cy) + rock);
      ctx.scale(dir * size, size);
      ctx.imageSmoothingEnabled = size < 1;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(p.layers[0].pics[turn * 2 + i], -at.x, -at.y);
      ctx.restore();
    };
    put(0);
    // (whoever's aboard doesn't show below the boat)
    ctx?.save();
    if (ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, W, y - this.cy + rock - 8 * size);
      ctx.clip();
    }
    aboard?.((d) => x + d * dir * size, y + rock - at.seat * size);
    ctx?.restore();
    put(1);
    this.wake(x, y, at.long * size, dir);
  }
  private wake(x: number, y: number, long: number, dir: 1 | -1) {
    const { ctx } = this;
    if (!ctx) return;
    const [sx, sy] = [x - this.cx, y - this.cy];
    ctx.fillStyle = GLINT[this.time];
    for (let i = 0; i < 26; i++) {
      const u = (hash(i, 1, 3) + this.clock * (0.12 + 0.1 * hash(i, 2, 3))) % 1;
      const px = sx + dir * long * (0.52 - u * 1.25);
      ctx.globalAlpha = 0.75 * (1 - u) * (0.4 + 0.6 * hash(i, 3, 3));
      ctx.fillRect(Math.round(px), Math.round(sy + 1 + (hash(i, 4, 3) * 9 * long) / 260), Math.max(1, Math.round((3 + 9 * hash(i, 5, 3)) * (long / 260))), Math.max(1, Math.round(long / 200)));
    }
    ctx.globalAlpha = 1;
  }
  /** A fishing rod from someone's hands to `tip` (from the hands), its line down to the water at (x, y); `bend` pulls the tip down. */
  rod(m: Marks, o: { tip: readonly [number, number]; line?: readonly [number, number]; bend?: number; snapped?: boolean }) {
    const { ctx } = this;
    if (!ctx) return;
    const { bend = 0, snapped } = o;
    const d = Math.sign(o.tip[0]);
    // (in both hands; what's left of a broken one, in the hand on its side)
    const near = (m.hands[0][0] - m.hands[1][0]) * d > 0 ? m.hands[0] : m.hands[1];
    const [hx, hy] = snapped ? near : [(m.hands[0][0] + m.hands[1][0]) / 2, (m.hands[0][1] + m.hands[1][1]) / 2];
    const at = (u: number): [number, number] => [hx + o.tip[0] * u + d * bend * 14 * u * u, hy + o.tip[1] * u + bend * 46 * u ** 2.6];
    const end = snapped ? 0.42 : 1;
    const n = 60;
    for (let i = -10; i <= n * end; i++) {
      const u = i / n;
      const [x, y] = at(u);
      const w = u < 0.12 ? 3 : u < 0.5 ? 2 : 1;
      ctx.fillStyle = this.colour("#2a1a20");
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, w + 1, w + 1);
    }
    for (let i = -10; i <= n * end; i++) {
      const u = i / n;
      const [x, y] = at(u);
      ctx.fillStyle = this.colour(u < 0.1 ? "#d8b074" : i % 9 === 0 ? "#e8e0d0" : "#a8683a");
      ctx.fillRect(Math.round(x), Math.round(y), u < 0.12 ? 2 : 1, u < 0.12 ? 2 : 1);
    }
    if (snapped) {
      const [x, y] = at(end);
      ctx.fillStyle = this.colour("#f4dca8");
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 2, 3, 3);
      return;
    }
    // the reel, and the line
    ctx.fillStyle = this.colour("#5a5e70");
    const [rx, ry] = at(0.05);
    ctx.fillRect(Math.round(rx) - 1, Math.round(ry) + 2, 4, 4);
    if (!o.line) return;
    const [tx, ty] = at(1);
    const [lx, ly] = [o.line[0] - this.cx, o.line[1] - this.cy];
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    const long = Math.max(1, Math.hypot(lx - tx, ly - ty));
    for (let i = 0; i < long; i++) {
      const u = i / long;
      const sag = Math.sin(u * Math.PI) * (bend ? 1 : 9) * d;
      ctx.fillRect(Math.round(tx + (lx - tx) * u - sag * 0.6), Math.round(ty + (ly - ty) * u + (bend ? 0 : Math.sin(u * Math.PI) * 5)), 1, 1);
    }
    if (!bend) {
      const bob = Math.round(Math.sin(this.clock * 2.2));
      ctx.fillStyle = "#d6453a";
      ctx.fillRect(Math.round(lx) - 1, Math.round(ly) - 3 + bob, 4, 3);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(Math.round(lx) - 1, Math.round(ly) + bob, 4, 1);
    }
  }
  /** A stick from someone's hand to a point of the place, with something on the end. */
  stick(m: Marks, to: readonly [number, number], name?: PropName) {
    const { ctx } = this;
    const [x, y] = [to[0] - this.cx, to[1] - this.cy];
    const [hx, hy] = m.hands[0];
    if (ctx) for (const edge of [1, 0]) for (let i = 0; i <= 90; i++) {
      const u = -0.12 + (i / 90) * 1.12;
      ctx.fillStyle = this.colour(edge ? "#2a1a20" : i % 17 === 0 ? "#7a5030" : "#b88450");
      ctx.fillRect(Math.round(hx + (x - hx) * u) - edge, Math.round(hy + (y - hy) * u) - edge, 2 + 2 * edge, 2 + 2 * edge);
    }
    if (name) this.thing(name, 0, to[0], to[1], { size: 0.8, turn: x < hx ? 0.35 : -0.35, flip: x > hx });
  }

  // --- Fire, water, air -------------------------------------------------------------------------

  /** A campfire: `k` how high it burns (0: only embers). */
  fire(x: number, y: number, k: number) {
    const { ctx } = this;
    if (!ctx) return;
    const [sx, sy] = [Math.round(x - this.cx), Math.round(y - this.cy)];
    // the wood
    for (const [a, b, c, d, hex] of [[-20, 0, 9, -9, "#5e3f2c"], [20, 1, -8, -8, "#4a3024"], [-15, 3, 15, 0, "#7d583c"]] as const) {
      for (let i = 0; i <= 34; i++) {
        const u = i / 34;
        ctx.fillStyle = this.time === "night" && k < 0.3 ? "#241a22" : hex;
        ctx.fillRect(Math.round(sx + a + (c - a) * u), Math.round(sy + b + (d - b) * u) - 2, 4, 5);
      }
    }
    const beat = Math.floor(this.clock * 11);
    for (let i = -9; i <= 9; i += 2) {
      const on = hash(i, beat >> 2, 5);
      ctx.fillStyle = on > 0.6 ? "#ffb347" : on > 0.25 ? "#e8602c" : "#8a2a22";
      ctx.fillRect(sx + i, sy - 1 - (i & 2), 2, 2);
    }
    if (k < 0.05) return;
    const colours = ["#d6402a", "#f0702a", "#ffa53a", "#ffd45c", "#fff4b8"];
    const high = 44 * k;
    const wide = 12 + 11 * k;
    for (let ring = 0; ring < 5; ring++) {
      const size = 1 - ring * 0.19;
      ctx.fillStyle = colours[ring];
      for (let i = -24; i <= 24; i += 2) {
        const u = i / (wide * size);
        if (Math.abs(u) >= 1) continue;
        const lick = 0.55 + 0.45 * hash(i >> 2, beat, 7) + 0.25 * Math.sin(this.clock * 9 + i * 0.7);
        const tall = high * size * (1 - Math.abs(u) ** 1.7) * lick * (1 + 0.22 * Math.sin(i * 0.9 + 1));
        ctx.fillRect(sx + i, Math.round(sy - 2 - tall), 2, Math.round(tall));
      }
    }
    // sparks
    for (let i = 0; i < 9; i++) {
      const u = (this.clock * (0.35 + 0.3 * hash(i, 0, 2)) + hash(i, 1, 2)) % 1;
      ctx.fillStyle = u < 0.5 ? "#ffd86a" : "#f0803a";
      ctx.globalAlpha = (1 - u) * Math.min(1, k * 1.4);
      ctx.fillRect(Math.round(sx + (hash(i, 2, 2) - 0.5) * 26 + Math.sin(u * 9 + i) * 6), Math.round(sy - 14 - u * 84), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  /** Warm light round a fire in the dark, trembling. */
  glow(x: number, y: number, r: number, k: number) {
    const { ctx } = this;
    if (!ctx || k <= 0) return;
    const [sx, sy] = [x - this.cx, y - this.cy];
    const now = r * (1 + 0.04 * Math.sin(this.clock * 7) + 0.03 * Math.sin(this.clock * 11.3));
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const rings = 7;
    for (let i = rings; i >= 1; i--) {
      ctx.fillStyle = `rgba(255,${120 + 6 * (rings - i)},40,${0.052 * k})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, (now * i) / rings, (now * 0.62 * i) / rings, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  /** Smoke going up from a place, leaning with the wind. */
  smoke(x: number, y: number, o: { high?: number; wide?: number; k?: number; size?: number } = {}) {
    const { ctx } = this;
    if (!ctx) return;
    const { high = 90, wide = 16, k = 1, size = 1 } = o;
    const shades = this.time === "night" ? ["#3a4668", "#4a5878", "#5c6a8a"] : ["#a8a6ac", "#c6c3c4", "#e4e1dc"];
    const n = 16;
    for (let i = n - 1; i >= 0; i--) {
      const u = ((this.clock * 0.11 + i / n) % 1) ** 0.9;
      const r = (2.4 + u * wide * 0.62) * size;
      const px = x - this.cx + Math.sin(u * 6 + i * 1.3) * 5 * u * size + u * u * wide * 1.7;
      const py = y - this.cy - u * high;
      ctx.globalAlpha = clamp(k * 0.62 * Math.min(1, u * 9) * (1 - u) ** 0.8);
      for (let j = 0; j < 3; j++) {
        const q = r * (1 - j * 0.26);
        ctx.fillStyle = shades[j];
        for (let yy = -Math.ceil(q); yy <= q; yy++) {
          const half = Math.round(Math.sqrt(Math.max(0, q * q - yy * yy)));
          if (half) ctx.fillRect(Math.round(px - j * r * 0.16) - half, Math.round(py - j * r * 0.16) + yy, half * 2, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  /** A splash, `age` seconds after something fell in (or leapt out). */
  splash(x: number, y: number, age: number, size = 1) {
    const { ctx } = this;
    if (!ctx || age < 0 || age > 1.8) return;
    const [sx, sy] = [x - this.cx, y - this.cy];
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 16; i++) {
      const a = (hash(i, 0, 6) - 0.5) * 2.2;
      const v = (46 + 60 * hash(i, 1, 6)) * size;
      const px = sx + Math.sin(a) * v * age * 0.8;
      const py = sy - Math.cos(a) * v * age + 105 * size * age * age;
      if (py > sy) continue;
      const w = Math.max(1, Math.round((hash(i, 2, 6) > 0.5 ? 3 : 2) * size));
      ctx.fillStyle = i % 3 ? "#d8effc" : "#ffffff";
      ctx.fillRect(Math.round(px), Math.round(py), w, w);
    }
    for (const lag of [0, 0.3]) {
      const u = (age - lag) / 1.4;
      if (u <= 0 || u >= 1) continue;
      ctx.globalAlpha = 0.8 * (1 - u);
      ctx.fillStyle = "#ffffff";
      const r = (6 + 38 * u) * size;
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        ctx.fillRect(Math.round(sx + Math.cos(a) * r), Math.round(sy + Math.sin(a) * r * 0.26), 2, 1);
      }
    }
    ctx.globalAlpha = 1;
  }
  /** A few birds crossing the sky. */
  birds(y = 60, n = 5) {
    const { ctx } = this;
    if (!ctx || this.time === "night") return;
    ctx.fillStyle = this.time === "day" || this.time === "morning" ? "#3a4058" : "#2c2040";
    for (let i = 0; i < n; i++) {
      const x = ((this.clock * 15 + i * 23 + (i % 2) * 11) % (W + 260)) - 120 - this.cx * 0.08;
      const by = y + ((i * 17) % 23) + Math.sin(this.clock * 0.8 + i) * 3;
      const up = Math.floor(this.clock * 5 + i * 1.7) % 4;
      const w = [-2, -1, 1, -1][up];
      for (const s of [-1, 1]) for (let j = 1; j <= 4; j++) ctx.fillRect(Math.round(x + s * j), Math.round(by + (w * j) / 2 + (j > 2 ? 1 : 0)), 1, 1);
      ctx.fillRect(Math.round(x), Math.round(by), 1, 2);
    }
  }
  shootingStar(u: number) {
    const { ctx } = this;
    if (!ctx || u <= 0 || u >= 1) return;
    for (let i = 0; i < 44; i++) {
      ctx.fillStyle = `rgba(255,250,220,${(1 - i / 44) * Math.sin(Math.PI * u)})`;
      ctx.fillRect(Math.round(470 - u * 250 + i * 1.5), Math.round(16 + u * 84 - i * 0.5), i < 3 ? 2 : 1, i < 3 ? 2 : 1);
    }
  }

  // --- What's felt and said -----------------------------------------------------------------------

  /** Pixels from a little drawing: rows of letters, a colour for each. */
  private icon(rows: readonly string[], colours: Record<string, string>, x: number, y: number, k = 2, tinted = false) {
    const { ctx } = this;
    if (!ctx) return;
    rows.forEach((r, j) => [...r].forEach((c, i) => {
      if (!colours[c]) return;
      ctx.fillStyle = tinted ? this.colour(colours[c]) : colours[c];
      const [px, py] = [Math.round(x + i * k), Math.round(y + j * k)];
      ctx.fillRect(px, py, Math.round(x + (i + 1) * k) - px, Math.round(y + (j + 1) * k) - py);
    }));
  }
  heart(x: number, y: number, age: number) {
    if (age < 0 || age > 2.4) return;
    const pop = age < 0.2 ? 1 : 2;
    const rise = Math.min(1, age / 2.4);
    if (this.ctx) this.ctx.globalAlpha = age > 1.9 ? clamp((2.4 - age) * 2) : 1;
    this.icon([" oo   oo ", "ohho orro", "ohrrrrrro", "orrrrrrdo", " orrrrdo ", "  orrdo  ", "   odo   ", "    o    "], { o: "#5a1430", r: "#ee4d6e", h: "#ffd0d8", d: "#b82a50" }, x - this.cx - 4.5 * pop, y - this.cy - rise * 16 - 4 * pop, pop);
    if (this.ctx) this.ctx.globalAlpha = 1;
  }
  /** Round patches of colour, a row at a time: clouds and thoughts. */
  private puffs(x: number, y: number, list: readonly (readonly [number, number, number, number])[], colour: string, grow = 0, up = 0) {
    const { ctx } = this;
    if (!ctx) return;
    ctx.fillStyle = colour;
    for (const [a, b, rx, ry] of list) {
      const [w, h] = [rx + grow, ry + grow];
      if (w < 1 || h < 1) continue;
      for (let j = -Math.ceil(h); j <= h; j++) {
        const half = Math.round(w * Math.sqrt(Math.max(0, 1 - (j / h) ** 2)));
        if (half) ctx.fillRect(Math.round(x + a) - half, Math.round(y + b - up) + j, half * 2, 1);
      }
    }
  }
  /** A small rain cloud over someone's head. */
  gloom(m: Marks) {
    const { ctx } = this;
    if (!ctx) return;
    const k = Math.max(1, m.size * 0.55);
    const [x, y] = [m.x, m.crown - 17 * k + Math.sin(this.clock * 1.6) * 2];
    for (let i = 0; i < 8; i++) {
      const u = (this.clock * 1.1 + hash(i, 0, 8)) % 1;
      ctx.fillStyle = `rgba(150,206,246,${0.9 * (1 - u)})`;
      ctx.fillRect(Math.round(x + (-17 + i * 5) * k), Math.round(y + (5 + u * 14) * k), Math.max(1, Math.round(k * 0.7)), Math.round(4 * k));
    }
    const list = ([[0, 0, 13, 9], [-13, 3, 9, 6], [13, 3, 10, 6], [-6, -4, 8, 6], [6, -5, 9, 6], [0, 5, 18, 4]] as const).map(([a, b, c, d]) => [a * k, b * k, c * k, d * k] as const);
    this.puffs(x, y, list, "#2a2e44", 1);
    this.puffs(x, y, list, "#5d647e");
    this.puffs(x, y, list, "#7d859e", -1.6 * k, 1.4 * k);
    this.puffs(x, y, list, "#a4acc0", -3.6 * k, 2.8 * k);
  }
  /** A thought of home: a cloud with a house and a heart in it. */
  home(m: Marks, k: number) {
    const { ctx } = this;
    if (!ctx || k <= 0) return;
    const [x, y] = [m.x + 92, m.crown - 34];
    ctx.save();
    ctx.globalAlpha = clamp(k * 2);
    const list = [[0, 0, 54, 26], [-38, 8, 24, 17], [40, 8, 24, 17], [-22, -14, 26, 17], [20, -16, 28, 18], [-54, 39, 8, 6], [-66, 52, 5, 4]] as const;
    this.puffs(x, y, list, "#2a2440", 2);
    this.puffs(x, y, list, "#dfe6f2");
    this.puffs(x, y, list, "#ffffff", -3, 2);
    this.icon([
      "        cc      ", "       rrrr cc  ", "     rrRRRRrrc  ", "   rrRRRRRRRRrr ", " rrRRRRRRRRRRRRr", "   wwwwwwwwwww  ", "   wbbwddwbbww  ", "   wbbwddwbbww  ", "   wwwwdkwwwww  ", "   wwwwddwwwww  ", " gggggggggggggg ",
    ], { c: "#8a5a4a", r: "#8a2f2c", R: "#c04a3e", w: "#f2dfb4", b: "#ffcf5a", d: "#6a4630", k: "#f3cf62", g: "#5c9a48" }, x - 40, y - 18, 3);
    ctx.restore();
    if (k > 0.3) this.heart(m.x + 126 + this.cx, m.crown - 34 + this.cy, 0.5 + 0.2 * Math.sin(this.clock * 3));
  }

  private put(text: string, m: { x: number; crown: number }, kind: Words["kind"], from: number, to: number, t: number, dx = 0) {
    const k = clamp(Math.min((t - from) / 0.16, (to - t) / 0.16));
    if (k > 0) this.words.push({ text, x: m.x + dx, y: m.crown, kind, k });
  }
  /** Someone says something, from one moment to another. */
  say(m: Marks, text: string, from: number, to: number, t: number) {
    this.put(text, m, "say", from, to, t);
  }
  /** A sound, or a start. */
  bang(m: { x: number; crown: number }, text: string, from: number, to: number, t: number) {
    this.put(text, m, "bang", from, to, t);
  }
  /** A quiet sound. */
  hum(m: { x: number; crown: number }, text: string, from: number, to: number, t: number) {
    this.put(text, m, "hum", from, to, t);
  }
  /** Their hand farther from their face: what they hold up in it won't hide them. */
  hand(m: Marks): [number, number] {
    const [a, b] = m.hands;
    const [x, y] = Math.abs(a[0] - m.face[0]) > Math.abs(b[0] - m.face[0]) ? a : b;
    return [x + this.cx, y + this.cy];
  }
  zzz(m: { x: number; crown: number }) {
    for (let i = 0; i < 3; i++) {
      const u = (this.clock * 0.36 + i / 3) % 1;
      this.words.push({ text: "z", x: m.x + 8 + u * 26 + Math.sin(u * 7) * 3, y: m.crown - 2 - u * 42, kind: "zzz", k: Math.sin(Math.PI * u) });
    }
  }
}

/** Have a list of moments made, the first needed first; says how many of the first `soon` are still missing. */
export function prepare(needs: readonly Need[], soon: number): number {
  let missing = 0;
  needs.forEach((n, i) => {
    if (!warmFrame(n.look, n.id, n.frame, n.facing, n.quality) && i < soon) missing++;
  });
  return missing;
}

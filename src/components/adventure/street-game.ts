/**
 * People on the village map, between the rules (src/lib/adventure/stroll.ts)
 * and the screen (VillageMap): who's about, the keys and the stick, what
 * your hero can do where they are, and drawing everyone, behind the
 * buildings that are in front of them.
 */
import { gait } from "@/lib/adventure/live";
import type { Look } from "@/lib/adventure/looks";
import { MOTION, MOVE, facingOf, type MotionId } from "@/lib/adventure/motions";
import { corners, doorAt, doorNear, friendNear, greet, newStroller, onStreet, perform, sendTo, settleStreets, stroll, type Door, type Steer, type Streets, type Stroller } from "@/lib/adventure/stroll";
import { project } from "./lot/iso";
import { Pushing } from "./lot/live-game";
import { PERSON, asideOf, stampPerson, type PersonSprite } from "./lot/render";
import { personSprite } from "./person-sprites";

export interface Townsperson {
  key: string;
  name: string;
  look: Look | null;
  mine: boolean;
}
export interface StreetHud {
  /** Your hero is being walked (the camera goes with them). */
  walking: boolean;
  door: Door | null;
  friend: string | null;
  /** On the way somewhere by themselves. */
  going: boolean;
  /** Dancing, or whatever else they've been told to do on the spot. */
  doing: { id: MotionId; text: string; emote: string } | null;
}
type Ctx = CanvasRenderingContext2D;

/** People are drawn at least this big, however far out the map is (as if at this zoom). */
const SMALLEST = 0.4;
/** Below this zoom nobody's drawn but your hero's marker. */
export const PEOPLE_ZOOM = 0.055;

/** What covers people: puts the lots in front of a point over a small canvas that shows `box` of the map (before zoom) at `k` pixels a unit. False if there's nothing there. */
export type Cover = (ctx: Ctx, at: { x: number; y: number }, box: { x0: number; y0: number; x1: number; y1: number }, k: number) => boolean;

let scratch: HTMLCanvasElement | null = null;

export class StreetGame {
  private streets: Streets;
  readonly people: Stroller[];
  readonly keys = new Pushing();
  private who: Townsperson[];
  private walking = false;
  private following = false;
  /** The map is still coming in close, as a walk starts. */
  closing = false;
  private hud: StreetHud = { walking: false, door: null, friend: null, going: false, doing: null };
  private shown = "";
  private wait = 0;
  private seconds = 0;
  private listeners = new Set<() => void>();
  private onEnter: (plot: number) => void = () => {};

  constructor(streets: Streets, who: Townsperson[], back?: ReturnType<StreetGame["spot"]>) {
    this.streets = streets;
    this.who = who;
    const at = [...corners(streets).values()].map((c) => c.at);
    const door = streets.doors[0];
    this.people = who.map((p, i) => {
      const lane: [number, number] = p.mine ? [0, 0] : [((i * 37) % 21) / 10 - 1, ((i * 53) % 21) / 10 - 1];
      // your hero (and your friend) start by the first building; everyone else is spread about
      const [x, y] = i < 2 && door ? doorAt(door) : (at[(i * Math.ceil(at.length * 0.38) + 3) % Math.max(1, at.length)] ?? [1, 1]);
      const s = newStroller(p.key, p.name, p.mine, x + (i === 1 ? 1.6 : 0), y, lane);
      s.rest = 0.4 + ((i * 1.7) % 4);
      return s;
    });
    // (your hero, back where they were)
    if (back && Number.isFinite(back.x) && Number.isFinite(back.y)) [this.me.x, this.me.y] = [back.x, back.y];
    settleStreets(streets, this.people);
  }

  /** Where your hero is, and whether you're walking about as them, to come back to. */
  spot() {
    return { walking: this.walking, x: this.me.x, y: this.me.y };
  }
  get me(): Stroller {
    return this.people.find((p) => p.mine) ?? this.people[0];
  }
  get isWalking() {
    return this.walking;
  }
  get isFollowing() {
    return this.walking && this.following;
  }
  watch(on: boolean) {
    this.following = on;
  }
  comeClose(on: boolean) {
    this.closing = on;
  }
  tell(enter: (plot: number) => void) {
    this.onEnter = enter;
  }
  setPeople(who: Townsperson[]) {
    this.who = who;
  }
  setStreets(streets: Streets) {
    if (streets === this.streets) return;
    this.streets = streets;
    settleStreets(streets, this.people);
    this.refresh();
  }
  walk(on: boolean) {
    this.walking = on;
    this.following = on;
    if (!on) this.keys.clear();
    this.refresh();
  }
  /** Your hero has come out of a building. */
  comeOut(plot: number) {
    const door = this.streets.doors.find((d) => d.plot === plot);
    if (!door) return;
    const me = this.me;
    [me.x, me.y] = doorAt(door);
    [me.way, me.goal, me.act, me.dir] = [[], null, null, [0, 1]];
    this.refresh();
  }

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => {
      this.listeners.delete(f);
    };
  };
  snapshot = (): StreetHud => this.hud;

  step(dt: number) {
    this.seconds += dt;
    const p = this.walking ? this.keys.read() : null;
    let steer: Steer | null = null;
    if (p) {
      const [x, y] = [p.x + p.y, p.y - p.x];
      const [d, n] = [Math.hypot(x, y) || 1, Math.hypot(p.x, p.y)];
      steer = { x: (x / d) * n, y: (y / d) * n, run: p.run };
      this.following = true;
    }
    for (const e of stroll(this.streets, this.people, dt, steer)) this.onEnter(e.plot);
    if ((this.wait -= dt) <= 0) this.refresh();
  }
  private refresh() {
    this.wait = 0.15;
    const me = this.me;
    const going = this.walking && me.goal !== null;
    const door = this.walking && !going ? doorNear(this.streets, me.x, me.y) : null;
    const friend = this.walking && !me.act && !going ? friendNear(this.people, me) : null;
    const move = this.walking && me.act?.secs === Infinity ? MOVE[me.act.motion] : undefined;
    const next: StreetHud = { walking: this.walking, door, friend: friend ? friend.name : null, going, doing: move ? { id: move.id, text: move.doing, emote: move.emoji } : null };
    const key = JSON.stringify([next.walking, door?.plot, friend?.key, going, next.doing?.id]);
    if (key === this.shown) return;
    this.shown = key;
    this.hud = next;
    for (const f of this.listeners) f();
  }
  /** The use key: into the building here, or say hello. */
  use() {
    const { door, friend } = this.hud;
    if (door) this.enter(door.plot);
    else if (friend) this.hello();
  }
  /** Dance, or show how they feel, on the spot; whoever is near may join in. */
  perform(id: MotionId) {
    this.following = true;
    perform(this.me, this.people, id);
    this.refresh();
  }
  /** Enough of that. */
  stop() {
    this.me.act = null;
    this.refresh();
  }
  hello() {
    const o = friendNear(this.people, this.me);
    if (o) greet(this.me, o);
    this.refresh();
  }
  /** Walk to a building's door and go in. */
  enter(plot: number): boolean {
    const door = this.streets.doors.find((d) => d.plot === plot);
    if (!door) return false;
    this.following = true;
    const to = doorAt(door);
    if (Math.hypot(to[0] - this.me.x, to[1] - this.me.y) < 1.2) {
      this.onEnter(plot);
      return true;
    }
    const ok = sendTo(this.streets, this.me, to, plot);
    this.refresh();
    return ok;
  }
  /** Walk to a point of the streets. */
  goTo(x: number, y: number): boolean {
    this.following = true;
    const ok = onStreet(this.streets, x, y) && sendTo(this.streets, this.me, [x, y]);
    this.refresh();
    return ok;
  }

  private spriteOf(a: Stroller, close: number): PersonSprite | null {
    const look = this.who.find((w) => w.key === a.key)?.look ?? null;
    const { id, t } = a.act
      ? { id: a.act.motion, t: Math.max(0, a.act.t / MOTION[a.act.motion].secs) % 1 }
      : (gait(a.pace, a.gone) ?? { id: "stand" as const, t: ((this.seconds + a.key.length) / MOTION.stand.secs) % 1 });
    return personSprite(look, id, t, facingOf(a.dir[0] - a.dir[1], a.dir[0] + a.dir[1]), `street ${a.key}`, close);
  }

  /** Draw everyone. `toCanvas` gives the canvas pixel of a point of the map; `k` is canvas pixels to a unit of the map. */
  draw(ctx: Ctx, village: readonly [number, number], toCanvas: (x: number, y: number) => [number, number], k: number, zoom: number, dpr: number, cover: Cover | null) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "medium";
    const [W, H] = [ctx.canvas.width, ctx.canvas.height];
    const big = Math.max(zoom, SMALLEST) / zoom;
    const scale = k * big;
    const list = [...this.people].sort((a, b) => a.x + a.y - b.x - b.y);
    const marks: (() => void)[] = [];
    for (const a of list) {
      if (zoom < PEOPLE_ZOOM && !a.mine) continue;
      const [px, py] = project(a.x, a.y, 0);
      const [mx, my] = [village[0] + px, village[1] + py];
      const [x, y] = toCanvas(mx, my);
      if (x < -30 * scale || x > W + 30 * scale || y < -10 || y > H + 44 * scale) continue;
      const s = this.spriteOf(a, PERSON * scale);
      const tall = s ? (s.ground - s.crown) * PERSON : 30;
      if (zoom >= PEOPLE_ZOOM && s) {
        // (somebody turning cartwheels needs more room)
        const [wide, over] = s.whole ? [28, 14] : [15, 5];
        const box = { x0: mx - wide * big, x1: mx + wide * big, y0: my - (tall + over) * big, y1: my + 4 * big };
        const hidden = cover && big === 1 ? this.behind(a, s, box, k, cover) : null;
        if (hidden) {
          const [bx, by] = toCanvas(box.x0, box.y0);
          if (a.mine) {
            // (your own hero shows faintly through what's in front)
            ctx.globalAlpha = 0.3;
            put(ctx, s, x, y, scale);
            ctx.globalAlpha = 1;
          }
          ctx.drawImage(hidden, 0, 0, hidden.width, hidden.height, bx, by, hidden.width, hidden.height);
        } else put(ctx, s, x, y, scale);
      }
      const top = y - (tall + 2) * scale;
      const u = dpr * Math.max(0.8, Math.min(1.6, zoom));
      if (a.mine)
        marks.push(() => {
          ctx.fillStyle = "#f2c94c";
          ctx.strokeStyle = "rgba(60,40,10,0.8)";
          ctx.lineWidth = u;
          ctx.beginPath();
          ctx.moveTo(x - 5 * u, top - 8 * u);
          ctx.lineTo(x + 5 * u, top - 8 * u);
          ctx.lineTo(x, top - 1.5 * u);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      const says = a.says?.text;
      if (says && zoom > 0.2)
        marks.push(() => {
          const by = top - (a.mine ? 21 : 12) * u;
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#2b2321";
          ctx.lineWidth = u;
          ctx.beginPath();
          ctx.roundRect(x - 10 * u, by - 9 * u, 20 * u, 17 * u, 5 * u);
          ctx.fill();
          ctx.stroke();
          ctx.font = `${12 * u}px system-ui, sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = "#2b2321";
          ctx.fillText(says, x, by);
        });
    }
    for (const f of marks) f();
    ctx.restore();
  }

  /** Someone's picture with what's in front of them taken out (null when nothing is). */
  private behind(a: Stroller, s: PersonSprite, box: { x0: number; y0: number; x1: number; y1: number }, k: number, cover: Cover): HTMLCanvasElement | null {
    scratch ??= document.createElement("canvas");
    const [w, h] = [Math.ceil((box.x1 - box.x0) * k), Math.ceil((box.y1 - box.y0) * k)];
    if (scratch.width !== w) scratch.width = w;
    if (scratch.height !== h) scratch.height = h;
    const c = scratch.getContext("2d");
    if (!c) return null;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, w, h);
    c.imageSmoothingQuality = "medium";
    put(c, s, w / 2, h - 4 * k, k);
    c.globalCompositeOperation = "destination-out";
    return cover(c, a, box, k) ? scratch : null;
  }
}

/** Someone's picture, with their feet (and shadow) at a point of a canvas. */
function put(ctx: Ctx, s: PersonSprite, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x + asideOf(s) * scale, y);
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.4 * scale, 3 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale((s.mirror ? -PERSON : PERSON) * scale, PERSON * scale);
  stampPerson(ctx, s, s.ground);
  ctx.restore();
}

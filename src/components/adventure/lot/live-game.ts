/**
 * A building being lived in, between the rules (src/lib/adventure/live.ts)
 * and the screen (LotView, LotCanvas): the people in it, the keys and the
 * stick being pushed, the lights that are off, and what the screen says
 * your hero can do where they are.
 */
import { actsOf, type Act } from "@/lib/adventure/acts";
import { GROUND, ITEM, LOT_H, type Grid, type PlacedItem, type Spot } from "@/lib/adventure/home";
import { around, begin, choicesFor, drift, floorOf, getOff, inUse, makeWorld, motionOf, newActor, perform, settle, stairsBy, takeStairs, tick, walkTo, whereIs, type Actor, type Choice, type Push, type Use, type World } from "@/lib/adventure/live";
import type { Look } from "@/lib/adventure/looks";
import { MOTION, MOVE, facingOf, type MotionId } from "@/lib/adventure/motions";
import { personSprite } from "../person-sprites";
import { turnVector, type Rot } from "./iso";
import { PERSON, type Walker } from "./render";

export interface Resident {
  key: string;
  name: string;
  look: Look | null;
  mine: boolean;
}

/** What the screen shows about your hero: what's in reach, and what they're doing. */
export interface Hud {
  /** The nearest thing and what can be done with it. */
  thing: { uid: string; name: string; choices: Choice[] } | null;
  /** Other things in reach (their usual act). */
  others: { name: string; choice: Choice }[];
  /** Someone to say hello to. */
  friend: string | null;
  doing: { text: string; emote: string; uid: string; act: string } | null;
  walking: boolean;
  /** Stairs within reach: which way they go from here, whether they lead anywhere, and whether the use key takes them. */
  stairs: { uid: string; up: boolean; ways: boolean; first: boolean } | null;
  /** At the lot's front, by the street. */
  street: boolean;
}
const NOTHING: Hud = { thing: null, others: [], friend: null, doing: null, walking: false, stairs: null, street: false };

const HELLO: Act = { id: "hello", verb: "Say hello", doing: "saying hello", motion: "wave", emote: "👋", at: "by", secs: 2.4 };

const KEYS: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
export const isMoveKey = (code: string) => code in KEYS;

/** Keys held down and the stick, as one push across the screen (right and down). */
export class Pushing {
  private held = new Set<string>();
  private stick: readonly [number, number] = [0, 0];
  private fast = false;
  press(code: string, down: boolean) {
    if (down) this.held.add(code);
    else this.held.delete(code);
  }
  run(on: boolean) {
    this.fast = on;
  }
  tilt(x: number, y: number) {
    this.stick = [x, y];
  }
  clear() {
    this.held.clear();
    this.stick = [0, 0];
    this.fast = false;
  }
  /** Right and down across the screen (up to 1), or null for nothing. */
  read(): { x: number; y: number; run: boolean } | null {
    let [x, y] = this.stick;
    const run = this.fast || Math.hypot(x, y) > 0.94;
    for (const k of this.held) {
      x += KEYS[k]?.[0] ?? 0;
      y += KEYS[k]?.[1] ?? 0;
    }
    const d = Math.hypot(x, y);
    return d < 0.15 ? null : { x: d > 1 ? x / d : x, y: d > 1 ? y / d : y, run };
  }
}

export class LiveGame {
  world: World;
  readonly actors: Actor[];
  readonly keys = new Pushing();
  readonly off = new Set<string>();
  /** People do things by themselves, and time goes by. */
  playing = false;
  /** The camera goes with your hero. */
  follow = true;
  /** …and is still coming in close. */
  closing = false;
  private people: Resident[];
  private hud: Hud = NOTHING;
  private shown = "";
  private wait = 0;
  private seconds = 0;
  private rot: Rot = 0;
  private listeners = new Set<() => void>();
  private onStart: (use: Use) => void = () => {};
  private onFloor: (lv: number) => void = () => {};

  constructor(grid: Grid, people: Resident[], at: readonly Spot[]) {
    this.world = makeWorld(grid);
    this.people = people;
    this.actors = people.map((p, i) => newActor(p.key, at[Math.min(i, at.length - 1)], p.mine));
  }

  get me(): Actor {
    return this.actors.find((a) => a.mine) ?? this.actors[0];
  }
  /** Who to tell when your hero starts on something, or changes floor. */
  tell(start: (use: Use) => void, floor: (lv: number) => void) {
    this.onStart = start;
    this.onFloor = floor;
  }
  play(on: boolean) {
    this.playing = on;
    if (!on) this.keys.clear();
    this.refresh();
  }
  /** Have the camera go with your hero, or stay. */
  watch(on: boolean) {
    this.follow = on;
  }
  comeClose(on: boolean) {
    this.closing = on;
  }
  setPeople(people: Resident[]) {
    this.people = people;
  }
  setGrid(grid: Grid) {
    if (grid === this.world.grid) return;
    this.world = makeWorld(grid);
    for (const a of this.actors) settle(this.world, a);
    this.refresh();
  }

  subscribe = (f: () => void) => {
    this.listeners.add(f);
    return () => {
      this.listeners.delete(f);
    };
  };
  snapshot = (): Hud => this.hud;

  /** Time going by: `rot` turns the keys to the way the building is seen. */
  step(dt: number, rot: Rot) {
    this.rot = rot;
    this.seconds += dt;
    if (!this.playing) return;
    const p = this.keys.read();
    let push: Push | null = null;
    if (p) {
      const [x, y] = turnVector(p.x + p.y, p.y - p.x, -rot);
      const d = Math.hypot(x, y) || 1;
      const n = Math.hypot(p.x, p.y);
      push = { x: (x / d) * n, y: (y / d) * n, run: p.run };
      this.follow = true;
    }
    for (const e of tick(this.world, this.actors, dt, push)) {
      const mine = e.key === this.me.key;
      if (e.type === "floor" && mine) this.onFloor(e.lv);
      if (e.type !== "start") continue;
      const a = this.actors.find((x) => x.key === e.key)!;
      a.says = { text: e.use.act.emote, left: 2.6 };
      if (e.use.act.flips) {
        if (!this.off.delete(e.use.uid)) this.off.add(e.use.uid);
        if (mine) this.onStart(e.use);
        getOff(a);
        continue;
      }
      if (mine) this.onStart(e.use);
    }
    // short jobs finish by themselves
    const u = this.me.use;
    if (u && u.t > u.act.secs && (u.act.id === "hello" || (u.act.at === "by" && !u.act.trains && u.act.secs <= 8))) getOff(this.me);
    this.wait -= dt;
    if (this.wait <= 0) this.refresh();
  }

  /** Work out what the screen says (told to it only when that changes). */
  refresh() {
    this.wait = 0.12;
    const a = this.me;
    const w = this.world;
    // (a dance goes on until it's stopped; a gesture is over in a moment)
    const move = a.move?.secs === Infinity ? MOVE[a.move.motion] : undefined;
    const free = this.playing && !a.path && !a.use && !a.climb && !move;
    const near = free ? around(w, a) : [];
    const used = a.use && w.things.get(a.use.uid);
    const thing = used ?? near[0];
    const named = (p: PlacedItem) => ({ uid: p.uid, name: ITEM[p.item].name, choices: choicesFor(w, p).slice(0, 6) });
    const friend = free ? this.friendNear() : null;
    const steps = free ? stairsBy(w, a) : null;
    const next: Hud = {
      thing: thing ? named(thing) : null,
      others: used ? [] : near.slice(1, 4).map((p) => ({ name: ITEM[p.item].name, choice: choicesFor(w, p)[0] })),
      friend: friend ? (this.people.find((p) => p.key === friend.key)?.name ?? null) : null,
      doing: a.use ? { text: a.use.act.doing, emote: a.use.act.emote, uid: a.use.uid, act: a.use.act.id } : move ? { text: move.doing, emote: move.emoji, uid: "", act: move.id } : null,
      walking: a.path !== null || a.climb !== null,
      stairs: steps ? { uid: steps.p.uid, up: steps.up, ways: steps.ways, first: steps.ways && (steps.facing || (!thing && !friend)) } : null,
      street: free && a.lv === GROUND && a.y > LOT_H - 2.5,
    };
    const key = JSON.stringify([next.thing?.uid, next.thing?.choices.map((c) => [c.uid, c.act.id, c.on]), next.others.map((o) => o.choice.uid), next.friend, next.doing, next.walking, next.stairs, next.street]);
    if (key === this.shown) return;
    this.shown = key;
    this.hud = next;
    for (const f of this.listeners) f();
  }

  private friendNear(): Actor | null {
    const a = this.me;
    return this.actors.find((o) => o !== a && o.lv === a.lv && Math.hypot(o.x - a.x, o.y - a.y) < 1.5 && o.use?.motion !== "sleep") ?? null;
  }

  /** Do something (walking there first). False if there's no way to it. */
  choose(c: Choice): boolean {
    const a = this.me;
    const now = a.use;
    // another thing to do on the same seat: no need to get up
    if (now?.spot && now.on && ((c.on && c.on.uid === now.on.uid && c.on.place === now.on.place) || (!c.on && c.act.at === "on" && !c.act.places && c.uid === now.on.uid))) {
      a.use = { ...now, ...c, on: now.on, motion: c.act.motion, t: 0 };
      a.says = { text: c.act.emote, left: 2.6 };
      this.onStart(a.use);
      this.refresh();
      return true;
    }
    this.follow = true;
    const ok = begin(this.world, a, c, this.actors.filter((o) => o !== a));
    this.refresh();
    return ok;
  }
  /** The use key: the nearest thing's usual act, or stop. */
  useNearest(): boolean {
    if (this.me.use || this.me.move?.secs === Infinity) {
      this.stop();
      return true;
    }
    this.refresh();
    if (this.hud.stairs?.first) return this.takeStairs(this.hud.stairs.uid, this.hud.stairs.up);
    const c = this.hud.thing?.choices[0];
    if (c) return this.choose(c);
    if (this.hud.friend) {
      this.greet();
      return true;
    }
    return false;
  }
  greet() {
    const o = this.friendNear();
    const a = this.me;
    if (!o || a.climb) return;
    const say = (x: Actor, to: Actor, late: number) => {
      const d = Math.hypot(to.x - x.x, to.y - x.y) || 1;
      if (x.use?.spot || x.climb) {
        x.says = { text: "👋", left: 2.4 };
        return;
      }
      getOff(x);
      x.dir = [(to.x - x.x) / d, (to.y - x.y) / d];
      x.use = { uid: "", act: HELLO, motion: "wave", spot: null, from: { x: x.x, y: x.y }, t: -late };
      x.says = { text: "👋", left: 2.4 };
    };
    say(a, o, 0);
    say(o, a, 0.3);
    this.refresh();
  }
  /** Dance, or show how they feel, on the spot, facing us; whoever is near may join in. */
  perform(id: MotionId) {
    this.follow = true;
    const [x, y] = turnVector(Math.SQRT1_2, Math.SQRT1_2, -this.rot as Rot);
    perform(this.me, this.actors, id, [x, y]);
    this.refresh();
  }
  stop() {
    getOff(this.me);
    this.refresh();
  }
  walk(to: Spot): boolean {
    this.follow = true;
    const ok = walkTo(this.world, this.me, to);
    this.refresh();
    return ok;
  }
  /** Up or down some stairs (unsaid, to the floor your hero isn't on). False if they lead nowhere, or there's no way to them. */
  takeStairs(uid: string, up?: boolean): boolean {
    this.follow = true;
    const p = this.world.things.get(uid);
    const ok = Boolean(p) && takeStairs(this.world, this.me, uid, up ?? floorOf(this.me) <= p!.lv);
    this.refresh();
    return ok;
  }
  /** Whether some stairs come out anywhere. */
  leads(uid: string): boolean {
    return this.world.links.some((l) => l.uid === uid);
  }
  /** The floor your hero is to be seen on. */
  get floor(): number {
    return floorOf(this.me);
  }
  /** What tapping a thing does first. */
  usual(p: PlacedItem): Choice | null {
    return actsOf(p.item).length ? choicesFor(this.world, p)[0] : null;
  }

  /** Where the camera looks: your hero, as they're drawn, and how high up the stairs they are. */
  eye(): [number, number, number] {
    const at = whereIs(this.me);
    return [at.x, at.y, this.me.climb ? this.me.z : 0];
  }

  busy() {
    return inUse(this.actors);
  }

  /** Everyone, as the canvas draws them, at so many canvas pixels to a unit of the lot. */
  walkers(rot: Rot, scale = 1): Walker[] {
    return this.actors.map((a): Walker => {
      const look = this.people.find((p) => p.key === a.key)?.look ?? null;
      const at = whereIs(a);
      const d = drift(a);
      const dir: [number, number] = d.back ? [-a.dir[0], -a.dir[1]] : a.dir;
      const { id, t } = motionOf(a, this.seconds + (a.mine ? 0 : 1.3), (m) => MOTION[m].secs);
      const using = a.use && !a.pace && !(a.hop && a.hop.t < 0.6) ? a.use : null;
      const [vx, vy] = turnVector(dir[0], dir[1], rot);
      const lies = using?.spot?.lie;
      const thing = using?.on ? this.world.things.get(using.on.uid) : undefined;
      const says = a.says?.text ?? (using?.motion === "sleep" ? "💤" : undefined);
      return {
        key: a.key,
        sprite: personSprite(look, id, t, lies ? 0 : facingOf(vx - vy, vx + vy), a.key, PERSON * scale),
        lv: a.lv,
        x: at.x + a.dir[0] * d.ahead,
        y: at.y + a.dir[1] * d.ahead,
        z: at.z + d.up,
        rests: !using ? "feet" : lies ? "back" : using.spot?.chin ? "water" : MOTION[using.motion].sits ? "seat" : "feet",
        dir,
        ...(using?.spot?.chin ? { z: using.spot.chin } : {}),
        ...(thing && ITEM[thing.item].layer === "floor" ? { on: thing.uid } : {}),
        ...(a.climb ? { on: a.climb.flight.uid, climbs: true } : {}),
        ...(says ? { emote: says } : {}),
        mine: a.mine,
      };
    });
  }
}

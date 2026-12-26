/**
 * Moving people's pictures for the canvases: a moment of a motion
 * (src/lib/adventure/motions.ts) seen from one of eight sides. They're drawn
 * by workers (person-worker.ts), the ones needed now first; until one is
 * ready the nearest there is shows instead. Seen close they're drawn finer.
 */
import { EXAMPLES, lookKey, type Look } from "@/lib/adventure/looks";
import { MOTION, drawnFacing, type Facing, type MotionId } from "@/lib/adventure/motions";
import type { PersonSprite } from "./lot/render";
import { personMotion, type MotionRaster, type Quality } from "./people-art";
import type { Ask } from "./person-worker";

type Made = Omit<PersonSprite, "mirror" | "lap"> & { lap: readonly [number, number] };

/** Someone who hasn't made their character yet: a grey figure. */
const NOBODY = EXAMPLES[5].look;
/** How finely someone is drawn, coarsest first, and how many pixels that is to one of the coarsest. */
const FINE: readonly [Quality, number][] = [["low", 1], ["mid", 2], ["high", 4]];
const timesOf = (q: Quality) => FINE.find(([id]) => id === q)![1];

/** How much is kept, in pixels (the pictures longest unused go first). */
const KEEP = 45_000_000;
let kept = 0;
const made = new Map<string, Made>();
const asked = new Set<string>();
let queue: Ask[] = [];
/** At most this many given to each worker at once, so what's needed now needn't wait long. */
const AHEAD = 2;
interface Hand {
  worker: Worker;
  sent: number;
}
let hands: Hand[] | null | undefined;

function keep(key: string, quality: Quality, r: Omit<MotionRaster, "data"> & { data: Uint8ClampedArray }) {
  const canvas = document.createElement("canvas");
  canvas.width = r.w;
  canvas.height = r.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(r.w, r.h);
  image.data.set(r.data);
  ctx.putImageData(image, 0, 0);
  kept += r.w * r.h;
  while (kept > KEEP && made.size) {
    const [oldest, { canvas: c }] = made.entries().next().value!;
    kept -= c.width * c.height;
    made.delete(oldest);
  }
  // (measured in the coarsest picture's pixels, however fine this one is)
  const n = timesOf(quality);
  made.set(key, { canvas, w: r.w / n, h: r.h / n, x: r.x / n, ground: r.ground / n, seat: r.seat / n, crown: r.crown / n, chin: r.chin / n, lap: [r.lap[0] / n, r.lap[1] / n] });
}

function hire(): Hand[] | null {
  if (hands !== undefined) return hands;
  try {
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
    hands = Array.from({ length: n }, () => {
      const hand: Hand = { worker: new Worker(new URL("./person-worker.ts", import.meta.url), { type: "module" }), sent: 0 };
      hand.worker.onmessage = (e: MessageEvent<{ key: string; quality: Quality } & MotionRaster>) => {
        hand.sent = Math.max(0, hand.sent - 1);
        asked.delete(e.data.key);
        keep(e.data.key, e.data.quality, e.data);
        pump();
      };
      hand.worker.onerror = () => {
        // Without the workers, the page draws them itself.
        hands = null;
        asked.clear();
      };
      return hand;
    });
  } catch {
    hands = null;
  }
  return hands;
}
function pump() {
  const list = hire();
  if (!list) return;
  while (queue.length) {
    const free = list.reduce((a, b) => (b.sent < a.sent ? b : a));
    if (free.sent >= AHEAD) return;
    const ask = queue.shift()!;
    if (made.has(ask.key)) {
      asked.delete(ask.key);
      continue;
    }
    free.sent++;
    free.worker.postMessage(ask);
  }
}
/** Ask for a picture; `now` puts it before the ones asked for ahead of time. */
function request(ask: Ask, now: boolean) {
  if (made.has(ask.key)) return;
  if (asked.has(ask.key)) {
    if (!now) return;
    const i = queue.findIndex((q) => q.key === ask.key);
    if (i > 0) queue.unshift(...queue.splice(i, 1));
    return;
  }
  asked.add(ask.key);
  if (now) queue.unshift(ask);
  else queue.push(ask);
  pump();
}

const keyOf = (who: string, id: MotionId, frame: number, facing: number, quality: Quality) => `${who}/${id}/${frame}/${facing}/${quality}`;
const askFor = (look: Look | null, who: string, id: MotionId, frame: number, facing: 0 | 1 | 2 | 3 | 4, quality: Quality): Ask => ({ key: keyOf(who, id, frame, facing, quality), look: look ?? NOBODY, grey: !look, id, frame, facing, quality });
const whoIs = (look: Look | null) => (look ? lookKey(look) : "nobody");

/** What each person showed last, for while the next picture is being made. */
const last = new Map<string, string>();

/**
 * Someone's picture at a moment of a motion (`t` 0–1), facing a way. `as`
 * tells people apart who look the same. `close`: how many screen pixels one
 * of the coarsest picture's takes up, so it's drawn as finely as shows. Null
 * only until their first picture is ready.
 */
export function personSprite(look: Look | null, id: MotionId, t: number, facing: Facing, as: string, close = 1): PersonSprite | null {
  const who = whoIs(look);
  const { facing: side, mirror } = drawnFacing(facing);
  const frames = MOTION[id].frames;
  const frame = Math.min(frames - 1, Math.max(0, Math.floor(t * frames)));
  const best = close > 2.3 ? 2 : close > 1.1 ? 1 : 0;
  const out = (s: Made): PersonSprite => ({ ...s, mirror, lap: side > 2 ? s.lap : null });
  const crew = hire();
  let have: Made | undefined;
  // the finest there is, up to what shows; what's missing is asked for, the coarser first
  for (let q = best; q >= 0; q--) {
    const quality = FINE[q][0];
    const key = keyOf(who, id, frame, side, quality);
    const s = have ? undefined : made.get(key);
    if (s) {
      // (used just now: keep it longest)
      made.delete(key);
      made.set(key, s);
      last.set(as, key);
      have = s;
      break;
    }
    if (crew) request(askFor(look, who, id, frame, side, quality), true);
  }
  if (have) return out(have);
  if (!crew) {
    const a = askFor(look, who, id, frame, side, "low");
    keep(a.key, "low", personMotion(a.look, id, frame, side, "low", a.grey));
    const s = made.get(a.key);
    if (s) return out(s);
  }
  // another moment of the same motion from the same side, or whatever they looked like last
  for (let i = 1; i < frames; i++)
    for (let q = best; q >= 0; q--) {
      const near = made.get(keyOf(who, id, (frame + frames - i) % frames, side, FINE[q][0]));
      if (near) return out(near);
    }
  const was = last.get(as);
  const old = was ? made.get(was) : undefined;
  return old ? { ...old, mirror, lap: null } : null;
}

/** Have someone's usual pictures made ahead of time: walking and standing, the ways people face most first. */
export function warmUp(look: Look | null, motions: readonly MotionId[], sides: readonly (0 | 1 | 2 | 3 | 4)[] = [1, 3, 0, 2, 4], quality: Quality = "low") {
  if (typeof window === "undefined" || !hire()) return;
  const who = whoIs(look);
  for (const side of sides) for (const id of motions) for (let f = 0; f < MOTION[id].frames; f++) request(askFor(look, who, id, f, side, quality), false);
}
/** Forget what was asked for ahead of time (when the screen it was for closes). */
export function calmDown() {
  for (const q of queue) asked.delete(q.key);
  queue = [];
}

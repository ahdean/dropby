/**
 * Moving people's pictures for the canvases: a moment of a motion
 * (src/lib/adventure/motions.ts) seen from one of eight sides. They're drawn
 * by a worker (person-worker.ts), the ones needed now first; until one is
 * ready the nearest there is shows instead.
 */
import { EXAMPLES, lookKey, type Look } from "@/lib/adventure/looks";
import { MOTION, drawnFacing, type Facing, type MotionId } from "@/lib/adventure/motions";
import type { PersonSprite } from "./lot/render";
import { personMotion, type MotionRaster } from "./people-art";
import type { Ask } from "./person-worker";

type Made = Omit<PersonSprite, "mirror" | "lap"> & { lap: readonly [number, number] };

/** Someone who hasn't made their character yet: a grey figure. */
const NOBODY = EXAMPLES[5].look;
/** How many pictures are kept (the longest unused go first). */
const KEEP = 1500;
const made = new Map<string, Made>();
const asked = new Set<string>();
let queue: Ask[] = [];
let sent = 0;
/** At most this many given to the worker at once, so what's needed now needn't wait long. */
const AHEAD = 2;
let worker: Worker | null | undefined;

function keep(key: string, r: Omit<MotionRaster, "data"> & { data: Uint8ClampedArray }) {
  const canvas = document.createElement("canvas");
  canvas.width = r.w;
  canvas.height = r.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(r.w, r.h);
  image.data.set(r.data);
  ctx.putImageData(image, 0, 0);
  if (made.size >= KEEP) made.delete(made.keys().next().value!);
  made.set(key, { canvas, x: r.x, ground: r.ground, seat: r.seat, crown: r.crown, chin: r.chin, lap: r.lap });
}

function hire(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL("./person-worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ key: string } & MotionRaster>) => {
      sent = Math.max(0, sent - 1);
      asked.delete(e.data.key);
      keep(e.data.key, e.data);
      pump();
    };
    worker.onerror = () => {
      // Without the worker, the page draws them itself.
      worker = null;
      sent = 0;
      asked.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}
function pump() {
  const w = hire();
  while (w && sent < AHEAD && queue.length) {
    const ask = queue.shift()!;
    if (made.has(ask.key)) {
      asked.delete(ask.key);
      continue;
    }
    sent++;
    w.postMessage(ask);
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

const keyOf = (who: string, id: MotionId, frame: number, facing: number) => `${who}/${id}/${frame}/${facing}`;
const askFor = (look: Look | null, who: string, id: MotionId, frame: number, facing: 0 | 1 | 2 | 3 | 4): Ask => ({ key: keyOf(who, id, frame, facing), look: look ?? NOBODY, grey: !look, id, frame, facing });
const whoIs = (look: Look | null) => (look ? lookKey(look) : "nobody");

/** What each person showed last, for while the next picture is being made. */
const last = new Map<string, string>();

/**
 * Someone's picture at a moment of a motion (`t` 0–1), facing a way. `as`
 * tells people apart who look the same. Null only until their first picture
 * is ready.
 */
export function personSprite(look: Look | null, id: MotionId, t: number, facing: Facing, as: string): PersonSprite | null {
  const who = whoIs(look);
  const { facing: side, mirror } = drawnFacing(facing);
  const frames = MOTION[id].frames;
  const frame = Math.min(frames - 1, Math.max(0, Math.floor(t * frames)));
  const key = keyOf(who, id, frame, side);
  let s = made.get(key);
  if (s) {
    // (used just now: keep it longest)
    made.delete(key);
    made.set(key, s);
    last.set(as, key);
    return { ...s, mirror, lap: side > 2 ? s.lap : null };
  }
  if (hire()) request(askFor(look, who, id, frame, side), true);
  else {
    const a = askFor(look, who, id, frame, side);
    keep(key, personMotion(a.look, id, frame, side, "low", a.grey));
    s = made.get(key);
    if (s) return { ...s, mirror, lap: side > 2 ? s.lap : null };
  }
  // another moment of the same motion from the same side, or whatever they looked like last
  for (let i = 1; i < frames; i++) {
    const near = made.get(keyOf(who, id, (frame + frames - i) % frames, side));
    if (near) return { ...near, mirror, lap: side > 2 ? near.lap : null };
  }
  const was = last.get(as);
  const old = was ? made.get(was) : undefined;
  return old ? { ...old, mirror, lap: null } : null;
}

/** Have someone's usual pictures made ahead of time: walking and standing, the ways people face most first. */
export function warmUp(look: Look | null, motions: readonly MotionId[], sides: readonly (0 | 1 | 2 | 3 | 4)[] = [1, 3, 0, 2, 4]) {
  if (typeof window === "undefined" || !hire()) return;
  const who = whoIs(look);
  for (const side of sides) for (const id of motions) for (let f = 0; f < MOTION[id].frames; f++) request(askFor(look, who, id, f, side), false);
}
/** Forget what was asked for ahead of time (when the screen it was for closes). */
export function calmDown() {
  for (const q of queue) asked.delete(q.key);
  queue = [];
}

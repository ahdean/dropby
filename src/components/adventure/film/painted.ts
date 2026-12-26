/** The story's painted scenery, ready to draw: asked for by name, painted by a worker, kept while it's likely to be wanted again. */
import type { Layer } from "./places";
import { jobKey, run, type Done, type Job } from "./paint-jobs";

export interface PaintedLayer extends Omit<Layer, "pics"> {
  pics: HTMLCanvasElement[];
}
export interface Painted extends Omit<Done, "layers"> {
  layers: PaintedLayer[];
}
type Raw = Omit<Done, "layers"> & { layers: (Omit<Layer, "pics"> & { pics: { w: number; h: number; px: Uint32Array }[] })[] };

/** How many places and things are kept. */
const KEEP = 26;
const ready = new Map<string, Painted>();
const asked = new Set<string>();
let worker: Worker | null | undefined;

function keep(key: string, raw: Raw) {
  const layers = raw.layers.map((l) => ({
    ...l,
    pics: l.pics.map(({ w, h, px }) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      const image = ctx?.createImageData(w, h);
      if (ctx && image) {
        new Uint32Array(image.data.buffer).set(px);
        ctx.putImageData(image, 0, 0);
      }
      return c;
    }),
  }));
  ready.set(key, { ...raw, layers });
  while (ready.size > KEEP) ready.delete(ready.keys().next().value!);
}
function hire(): Worker | null {
  if (worker !== undefined) return worker;
  try {
    worker = new Worker(new URL("./paint-worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Raw & { key: string }>) => {
      const { key, ...raw } = e.data;
      asked.delete(key);
      keep(key, raw);
    };
    worker.onerror = () => {
      worker = null;
      asked.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}

/** Something painted, or null until it is (ask again). */
export function painted(job: Job): Painted | null {
  const key = jobKey(job);
  const have = ready.get(key);
  if (have) {
    ready.delete(key);
    ready.set(key, have);
    return have;
  }
  const w = hire();
  if (!w) {
    // (no workers here: the page paints it)
    keep(key, run(job));
    return ready.get(key)!;
  }
  if (!asked.has(key)) {
    asked.add(key);
    w.postMessage({ key, job });
  }
  return null;
}

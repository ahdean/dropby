/** Paints the story's scenery away from the page (paint-jobs.ts), asked and answered by painted.ts. */
import { run, type Job } from "./paint-jobs";

const answer = (m: unknown, t: Transferable[]) => (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage(m, t);

self.onmessage = (e: MessageEvent<{ key: string; job: Job }>) => {
  const done = run(e.data.job);
  const layers = done.layers.map((l) => ({ ...l, pics: l.pics.map((p) => ({ w: p.w, h: p.h, px: p.px })) }));
  answer({ key: e.data.key, ...done, layers }, layers.flatMap((l) => l.pics.map((p) => p.px.buffer as ArrayBuffer)));
};

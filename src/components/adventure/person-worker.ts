/**
 * Draws people's moments (people-art.ts) away from the page, so walking
 * doesn't stutter while pictures are made. Asked and answered by
 * person-sprites.ts.
 */
import type { Look } from "@/lib/adventure/looks";
import type { MotionId } from "@/lib/adventure/motions";
import { personMotion } from "./people-art";

export interface Ask {
  key: string;
  look: Look;
  grey: boolean;
  id: MotionId;
  frame: number;
  facing: 0 | 1 | 2 | 3 | 4;
}

self.onmessage = (e: MessageEvent<Ask>) => {
  const { key, look, grey, id, frame, facing } = e.data;
  const { data, ...rest } = personMotion(look, id, frame, facing, "low", grey);
  // (a copy: the engine keeps its own for a while)
  const copy = data.slice();
  (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage({ key, ...rest, data: copy }, [copy.buffer]);
};

/**
 * Draws people (people-art.ts) away from the page, moments of a motion and
 * still pictures, so nothing stutters while they're made. Asked and answered
 * by person-sprites.ts.
 */
import type { Look } from "@/lib/adventure/looks";
import type { MotionId } from "@/lib/adventure/motions";
import { personMotion, personRaster, type Quality, type ViewName } from "./people-art";

export interface Ask {
  key: string;
  look: Look;
  grey: boolean;
  id: MotionId;
  frame: number;
  facing: 0 | 1 | 2 | 3 | 4;
  quality: Quality;
  /** A still picture instead: the full body or the portrait. */
  still?: ViewName;
  /** For someone who's waiting for all of a motion (wholeMotion). */
  stage?: boolean;
  /** Not needed yet, and may never be. */
  later?: boolean;
}

const answer = (m: unknown, t: Transferable[]) => (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage(m, t);

self.onmessage = (e: MessageEvent<Ask>) => {
  const { key, look, grey, id, frame, facing, quality, still } = e.data;
  if (still) {
    const r = personRaster(look, still, quality, grey);
    const data = r.data.slice();
    return answer({ key, still, quality, w: r.w, h: r.h, data }, [data.buffer]);
  }
  const { data, ...rest } = personMotion(look, id, frame, facing, quality, grey);
  // (a copy: the engine keeps its own for a while)
  const copy = data.slice();
  answer({ key, quality, ...rest, data: copy }, [copy.buffer]);
};

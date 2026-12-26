"use client";

import { useEffect, useRef } from "react";
import { lookKey, type Look } from "@/lib/adventure/looks";
import { MOTION, type Facing, type MotionId } from "@/lib/adventure/motions";
import { stampPerson, type PersonSprite } from "./lot/render";
import { wholeMotion } from "./person-sprites";

/** Units of the drawing to a pixel of the coarsest picture (the sprites' own measure). */
const UNITS = 2;
/** A little room round them, in CSS pixels. */
const ROOM = 6;

/** How far a motion reaches from where the feet are, in the sprites' measure: to either side, up, and below the ground. */
function reach(frames: readonly PersonSprite[]) {
  let [side, up, down] = [0, 0, 0];
  for (const s of frames) {
    const { lift = 0, tilt = 0, aside = 0 } = s.whole ?? {};
    const a = (tilt * Math.PI) / 180;
    const hips = s.ground - (s.seat - 12 / UNITS);
    for (const [x, y] of [[-s.x, -s.ground], [s.w - s.x, -s.ground], [-s.x, s.h - s.ground], [s.w - s.x, s.h - s.ground]]) {
      const px = x * Math.cos(a) - (y + hips) * Math.sin(a) + aside / UNITS;
      const py = x * Math.sin(a) + (y + hips) * Math.cos(a) - hips - lift / UNITS;
      side = Math.max(side, Math.abs(px));
      up = Math.max(up, -py);
      down = Math.max(down, py);
    }
  }
  return { side, up, down };
}

/**
 * Someone moving, over and over, filling the box it's in (which has its own
 * size): as big as their still picture is there (`scale`, CSS pixels to a
 * unit of the drawing), or smaller if the motion needs more room. Whoever was
 * moving before goes on until all the pictures of the next are ready, so
 * they're only ever shown sharp; `onReady` says when the first are.
 */
export function MovingPerson({ look, motion, facing = 0, scale, title, onReady }: { look: Look; motion: MotionId; facing?: Facing; scale?: number; title: string; onReady: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const now = useRef<{ frames: PersonSprite[]; motion: MotionId; since: number; reach: ReturnType<typeof reach> } | null>(null);
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  });
  const key = lookKey(look);
  useEffect(() => {
    let raf = 0;
    let wait = 0;
    let have = false;
    const draw = (time: number) => {
      raf = requestAnimationFrame(draw);
      const c = ref.current;
      const box = c?.parentElement;
      const ctx = c?.getContext("2d");
      if (!c || !box || !ctx) return;
      const [W, H] = [box.clientWidth, box.clientHeight];
      const dpr = window.devicePixelRatio || 1;
      const usual = scale ?? Math.min(W / 200, H / 374);
      if (!have && time > wait) {
        wait = time + 50;
        const frames = wholeMotion(look, motion, facing, usual * dpr > 1.15 ? "high" : "mid");
        if (frames) {
          have = true;
          // (the same dance goes on from where it was)
          now.current = { frames, motion, since: now.current?.motion === motion ? now.current.since : time, reach: reach(frames) };
          ready.current();
        }
      }
      const it = now.current;
      if (!it || !W || !H) return;
      const { frames, reach: r } = it;
      const { secs } = MOTION[it.motion];
      const s = frames[Math.floor((((time - it.since) / 1000 / secs) % 1) * frames.length)] ?? frames[0];
      // CSS pixels to one of the sprite's measure
      const k = Math.min(usual * UNITS, (W / 2 - ROOM) / r.side, (H - ROOM * 2) / (r.up + r.down));
      // each pixel of the picture is drawn the same whole number of times over, and the canvas is scaled to fit
      const fine = s.canvas.width / s.w;
      const times = Math.max(1, Math.ceil((k * dpr) / fine));
      const [w, h] = [Math.round((W * times * fine) / k), Math.round((H * times * fine) / k)];
      if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
      const n = times * fine;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const ground = h - Math.round((ROOM * w) / W + r.down * n);
      ctx.translate(Math.round(w / 2) + Math.round((s.whole?.aside ?? 0) * (s.mirror ? -1 : 1) * (n / UNITS)), ground);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 38 * n, 7 * n, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.scale(s.mirror ? -n : n, n);
      ctx.imageSmoothingEnabled = Boolean(s.whole?.tilt);
      stampPerson(ctx, s, s.ground);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
    // the look is known by its key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, motion, facing, scale]);
  return <canvas ref={ref} role="img" aria-label={title} title={title} className="absolute inset-0 h-full w-full" />;
}

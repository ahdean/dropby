"use client";

import { useEffect, useRef } from "react";
import type { HabitatId } from "@/lib/adventure/wild";
import { SCENE_H, SCENE_W, paintScene } from "./wild-scene";

/** A habitat's pixel backdrop, filling its box; things drift in it unless `still` (or the device asks for less motion). */
export function WildScene({ habitat, still = false, className = "" }: { habitat: HabitatId; still?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    const calm = still || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) {
      paintScene(c, habitat, null);
      return;
    }
    // About ten frames a second: enough for drifting snow, in keeping with the pixels.
    let frame = 0;
    let last = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (now - last > 95) {
        last = now;
        paintScene(c, habitat, (now - start) / 1000);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [habitat, still]);
  return <canvas ref={ref} width={SCENE_W} height={SCENE_H} aria-hidden="true" className={`block h-full w-full object-cover ${className}`} style={{ imageRendering: "pixelated" }} />;
}

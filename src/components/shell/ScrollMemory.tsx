"use client";

import { useEffect } from "react";
import { note, recall, refreshed } from "@/lib/remember";

const KEY = "scroll";
const here = () => window.location.pathname + window.location.search;

/**
 * Comes back to the same height on the page after a refresh. The browser does
 * that by itself for a page that arrives whole, but most of this app's pages
 * fill in once their data has: this scrolls there as soon as the page is long
 * enough (for a few seconds, and never once you've started to scroll or tap).
 */
export function ScrollMemory() {
  useEffect(() => {
    const save = () => note(KEY, { at: here(), y: Math.round(window.scrollY) });
    const onHide = () => document.visibilityState === "hidden" && save();
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", onHide);

    const before = recall(KEY) as { at: string; y: number } | undefined;
    let raf = 0;
    const stop = () => cancelAnimationFrame(raf);
    if (refreshed() && before?.at === here() && before.y > 0) {
      const until = performance.now() + 6000;
      const go = () => {
        const room = document.documentElement.scrollHeight - window.innerHeight;
        if (room >= before.y && Math.abs(window.scrollY - before.y) > 1) window.scrollTo(0, before.y);
        // (a moment longer once there: things above it may still be filling in)
        if (performance.now() < until && here() === before.at) raf = requestAnimationFrame(go);
      };
      raf = requestAnimationFrame(go);
      for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) window.addEventListener(e, stop, { once: true, passive: true });
    }
    return () => {
      stop();
      for (const e of ["wheel", "touchstart", "pointerdown", "keydown"]) window.removeEventListener(e, stop);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, []);
  return null;
}

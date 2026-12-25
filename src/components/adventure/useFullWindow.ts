"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/**
 * Something that can fill the whole screen: the browser's own full screen
 * where it's allowed, and otherwise (an iPhone) the whole window. Esc, or
 * leaving the browser's full screen, ends it. With `start` it begins that way
 * (filling the window: the browser only gives its own full screen to a tap),
 * and `onChange` hears of every change.
 */
export function useFullWindow<T extends HTMLElement>(start = false, onChange?: (full: boolean) => void): { box: RefObject<T | null>; full: boolean; toggle: () => void } {
  const box = useRef<T>(null);
  const [full, setFull] = useState(start);
  useEffect(() => onChange?.(full), [full, onChange]);
  const toggle = () => {
    if (full) return setFull(false);
    setFull(true);
    const el = box.current as (T & { webkitRequestFullscreen?: () => void }) | null;
    try {
      if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
      else el?.webkitRequestFullscreen?.();
    } catch {
      // Filling the window will do.
    }
  };
  useEffect(() => {
    if (!full) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    // (only its own full screen ending: another picture's may be just closing)
    let ours = false;
    const onScreen = () => {
      if (document.fullscreenElement && document.fullscreenElement === box.current) ours = true;
      else if (ours) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onScreen);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onScreen);
      if (ours && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [full]);
  return { box, full, toggle };
}

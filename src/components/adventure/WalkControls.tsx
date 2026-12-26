"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

const TYPING = new Set(["INPUT", "TEXTAREA", "SELECT"]);
/** Keys going to something being typed in (or a dialog) aren't for walking. */
const busyElsewhere = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null;
  return e.ctrlKey || e.metaKey || e.altKey || (!!el && (TYPING.has(el.tagName) || el.isContentEditable));
};

const MOVE = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD"]);

/**
 * The movement keys (arrows or WASD, Shift to run) and the use key (E or the
 * space bar) for a picture on the page, while it's on screen: they don't
 * scroll the page, and they're left alone while something's being typed.
 */
export function useWalkKeys(on: boolean, picture: RefObject<HTMLElement | null>, keys: { move: (code: string, down: boolean) => void; run: (down: boolean) => void; use: () => void; pick?: (n: number) => void; /** M: the dances and gestures. */ moves?: () => void; clear: () => void; /** Esc. */ leave?: () => void; /** Whether a movement key is for walking just now. */ ready?: (code: string) => boolean }) {
  const latest = useRef(keys);
  useEffect(() => {
    latest.current = keys;
  });
  useEffect(() => {
    if (!on) return;
    const seen = () => {
      const r = picture.current?.getBoundingClientRect();
      return !!r && r.bottom > 60 && r.top < window.innerHeight - 60;
    };
    const down = (e: KeyboardEvent) => {
      if (busyElsewhere(e) || !seen()) return;
      if (e.key === "Shift") return latest.current.run(true);
      if (e.key === "Escape") return latest.current.leave?.();
      const { ready } = latest.current;
      if (MOVE.has(e.code)) {
        if (ready && !ready(e.code)) return;
        e.preventDefault();
        latest.current.move(e.code, true);
        return;
      }
      // (the space bar still presses a button that has the focus)
      const onButton = (e.target as HTMLElement | null)?.tagName === "BUTTON";
      if (e.code === "KeyE" || (e.code === "Space" && !onButton)) {
        if (ready && !ready("ArrowUp")) return;
        e.preventDefault();
        if (!e.repeat) latest.current.use();
        return;
      }
      if (e.code === "KeyM" && latest.current.moves) {
        if (!e.repeat) latest.current.moves();
        return;
      }
      const n = /^Digit([1-9])$/.exec(e.code);
      if (n && latest.current.pick) latest.current.pick(Number(n[1]) - 1);
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "Shift") latest.current.run(false);
      if (MOVE.has(e.code)) latest.current.move(e.code, false);
    };
    const away = () => latest.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", away);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", away);
      away();
    };
  }, [on, picture]);
}

/** Whether this is a screen that's touched (a phone or a tablet): it gets the walking stick. */
export function useTouch(): boolean {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(pointer: coarse)");
    const set = () => setTouch(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return touch;
}

/** A stick for the thumb: push it the way to walk, right to the edge to run. */
export function WalkStick({ onTilt, className = "" }: { onTilt: (x: number, y: number) => void; className?: string }) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const R = 46;
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / R;
    let y = (e.clientY - r.top - r.height / 2) / R;
    const d = Math.hypot(x, y);
    if (d > 1) [x, y] = [x / d, y / d];
    setAt({ x, y });
    onTilt(x, y);
  };
  const stop = () => {
    setAt(null);
    onTilt(0, 0);
  };
  return (
    <div
      className={`h-[112px] w-[112px] touch-none rounded-full border-4 border-black bg-black/35 select-none ${className}`}
      role="group"
      aria-label="Walking stick: push it the way to walk"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={(e) => at && move(e)}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="absolute top-1/2 left-1/2 h-12 w-12 rounded-full border-4 border-black bg-[#f2b832]" style={{ transform: `translate(calc(-50% + ${(at?.x ?? 0) * 34}px), calc(-50% + ${(at?.y ?? 0) * 34}px))` }} />
    </div>
  );
}

/** The column of small buttons in a picture's corner: a sign, what it does, and doing it. */
export function PictureButtons({ buttons }: { buttons: readonly (readonly [string, string, () => void])[] }) {
  return (
    <div className="absolute right-1 top-1 flex flex-col gap-1">
      {buttons.map(([sign, title, act]) => (
        <button key={title} type="button" title={title} aria-label={title} onClick={act} className="h-8 w-8 border-2 border-black bg-panel text-[18px] leading-none text-ink hover:bg-panel-2">
          {sign}
        </button>
      ))}
    </div>
  );
}

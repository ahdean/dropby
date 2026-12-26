"use client";

import { MOVES, type MotionId } from "@/lib/adventure/motions";

type Item = { id: MotionId; name: string; emoji: string };
const GROUPS: readonly (readonly [string, readonly Item[]])[] = [
  ["Dance", MOVES.filter((m) => m.kind === "dance")],
  ["Show how you feel", MOVES.filter((m) => m.kind === "feeling")],
];
const ABOUT = ["Get about", [{ id: "stand", name: "Stand", emoji: "🧍" }, { id: "walk", name: "Walk", emoji: "🚶" }, { id: "run", name: "Run", emoji: "🏃" }]] as const;

/** Everything someone can do on the spot, to tap: the dances, then the gestures (and, with `about`, standing, walking and running). As two rows to swipe along with `strip`, so whoever's dancing can be seen on a small screen. */
export function MovesMenu({ now, onPick, about = false, strip = false, className = "" }: { now?: string | null; onPick: (id: MotionId) => void; about?: boolean; strip?: boolean; className?: string }) {
  return (
    <div className={`overscroll-contain ${strip ? "space-y-1" : "overflow-y-auto"} ${className}`} role="group" aria-label="Dances and gestures">
      {[...GROUPS, ...(about ? [ABOUT] : [])].map(([title, list]) => (
        <div key={title} className={strip ? "" : "mb-1.5 last:mb-0"}>
          {!strip && <div className="mb-1 text-[14px] leading-tight text-ink-faint">{title}</div>}
          <div className={strip ? "flex gap-1 overflow-x-auto" : "flex flex-wrap gap-1"} role="group" aria-label={title}>
            {list.map((m) => (
              <button key={m.id} type="button" aria-pressed={now === m.id} onClick={() => onPick(m.id)} className={`flex-none whitespace-nowrap border-2 border-black px-1.5 py-1 text-[14px] leading-tight text-ink ${now === m.id ? "tile-join" : "bg-panel-2 hover:bg-panel-3"}`}>
                {m.emoji} {m.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The menu over a picture someone walks about in: down the left side, or (for a finger, on a small screen) two rows along the top, clear of them in the middle. */
export function MovesPanel({ touch, under = false, ...menu }: { touch: boolean; /** There's a button in the top left corner. */ under?: boolean; now?: string | null; onPick: (id: MotionId) => void }) {
  if (touch) return <MovesMenu strip {...menu} className={`pointer-events-auto absolute left-1 right-11 border-2 border-black bg-panel p-1 ${under ? "top-9" : "top-1"}`} />;
  return <MovesMenu {...menu} className="pointer-events-auto absolute bottom-12 left-1 top-11 w-[36%] max-w-[17rem] border-2 border-black bg-panel p-1.5" />;
}

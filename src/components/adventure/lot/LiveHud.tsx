"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import type { Choice } from "@/lib/adventure/live";
import { MovesPanel } from "../MovesMenu";
import { WalkStick, useTouch, useWalkKeys } from "../WalkControls";
import type { LiveGame } from "./live-game";

/**
 * Over the lot in live mode: what your hero can do where they are (the use
 * key does the first, the numbers the rest), what they're doing, and on a
 * touch screen a stick to walk with. It also listens to the keys. At the
 * front of the lot they can walk out to the street (`onLeave`), and by the
 * stairs go up or down them (`onStairs`). They can dance anywhere (M).
 */
export function LiveHud({ game, onStuck, onStairs, onLeave }: { game: LiveGame; onStuck: () => void; onStairs: (uid: string, up: boolean) => void; onLeave: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const touch = useTouch();
  const hud = useSyncExternalStore(game.subscribe, game.snapshot, game.snapshot);
  const go = (c: Choice) => {
    if (!game.choose(c)) onStuck();
  };
  const { thing, doing, stairs } = hud;
  // What's being done isn't offered again.
  const list = (thing?.choices ?? []).filter((c) => !doing || c.act.id !== doing.act || c.uid !== doing.uid);
  const [moves, setMoves] = useState(false);
  useWalkKeys(true, box, {
    move: (code, down) => game.keys.press(code, down),
    run: (down) => game.keys.run(down),
    use: () => {
      if (stairs?.first) onStairs(stairs.uid, stairs.up);
      else if (!game.useNearest() && hud.street) onLeave();
    },
    pick: (n) => {
      const c = list[n];
      if (c) go(c);
    },
    moves: () => setMoves((m) => !m),
    leave: () => setMoves(false),
    clear: () => game.keys.clear(),
  });
  // On a phone there's room for a few; the rest come out with a tap.
  const [open, setOpen] = useState<string | null>(null);
  const few = touch && open !== (thing?.uid ?? "");
  const shown = few ? list.slice(0, 3) : list;
  const others = few ? [] : hud.others;
  const more = few && list.length + hud.others.length > shown.length;
  const chip = "pointer-events-auto border-2 border-black px-2 py-1 text-[15px] leading-tight text-ink";
  const panel = moves && <MovesPanel touch={touch} now={doing?.act} onPick={(id) => game.perform(id)} />;
  return (
    <div ref={box} className="pointer-events-none absolute inset-0 select-none">
      <div className={`absolute inset-x-0 bottom-1 flex flex-col items-center gap-1 px-1 ${touch ? "pl-[124px]" : ""}`} role="group" aria-label="What you can do here">
        {doing && (
          <div className="flex items-center gap-1 border-2 border-black bg-panel px-2 py-1 text-[15px] leading-tight text-ink" aria-live="polite">
            <span>
              {doing.emote} {doing.text ? `You're ${doing.text}` : ""}
            </span>
            <button type="button" className="pointer-events-auto border-2 border-black bg-panel-2 px-1.5 text-[14px]" onClick={() => game.stop()}>
              {touch ? "Stop" : "Stop (E)"}
            </button>
          </div>
        )}
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
          {stairs && (
            <button type="button" className={`${chip} ${stairs.first ? "tile-locked" : "bg-panel hover:bg-panel-2"}`} onClick={() => onStairs(stairs.uid, stairs.up)}>
              {!touch && stairs.first && <kbd className="mr-1 border border-black/50 px-1 text-[12px]">E</kbd>}
              🪜 {!stairs.ways ? "Lay floor at the top of the stairs" : stairs.up ? "Go up" : "Go down"}
            </button>
          )}
          {thing && !doing && <span className="border-2 border-black bg-black/70 px-1.5 py-1 text-[14px] leading-tight text-white">{thing.name}</span>}
          {shown.map((c, i) => (
            <button key={`${c.uid}:${c.act.id}`} type="button" className={`${chip} ${i === 0 && !doing && !stairs?.first ? "tile-locked" : "bg-panel hover:bg-panel-2"}`} onClick={() => go(c)}>
              {!touch && <kbd className="mr-1 border border-black/50 px-1 text-[12px]">{i === 0 && !doing && !stairs?.first ? "E" : i + 1}</kbd>}
              {c.act.emote} {c.act.verb}
            </button>
          ))}
          {hud.friend && (
            <button type="button" className={`${chip} bg-panel hover:bg-panel-2`} onClick={() => game.greet()}>
              {!touch && !thing && !stairs?.first && <kbd className="mr-1 border border-black/50 px-1 text-[12px]">E</kbd>}
              👋 Say hello to {hud.friend}
            </button>
          )}
          {hud.street && (
            <button type="button" className={`${chip} ${thing || hud.friend || stairs?.first ? "bg-panel hover:bg-panel-2" : "tile-locked"}`} onClick={onLeave}>
              {!touch && !thing && !hud.friend && !stairs?.first && <kbd className="mr-1 border border-black/50 px-1 text-[12px]">E</kbd>}
              🚶 Out to the street
            </button>
          )}
          {others.map((o) => (
            <button key={o.choice.uid} type="button" className={`${chip} bg-panel opacity-85 hover:bg-panel-2`} title={`${o.name}: ${o.choice.act.verb}`} onClick={() => go(o.choice)}>
              {o.choice.act.emote} {o.name}
            </button>
          ))}
          {more && (
            <button type="button" className={`${chip} bg-panel`} aria-label="More to do here" onClick={() => setOpen(thing?.uid ?? "")}>
              More…
            </button>
          )}
          <button type="button" aria-expanded={moves} className={`${chip} ${moves ? "tile-join" : "bg-panel hover:bg-panel-2"}`} onClick={() => setMoves(!moves)}>
            {!touch && <kbd className="mr-1 border border-black/50 px-1 text-[12px]">M</kbd>}
            💃 Dance
          </button>
        </div>
      </div>
      {panel}
      {touch && <WalkStick className="pointer-events-auto absolute bottom-2 left-2" onTilt={(x, y) => game.keys.tilt(x, y)} />}
    </div>
  );
}

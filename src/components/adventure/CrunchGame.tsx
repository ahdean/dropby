"use client";

import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { PixelArt } from "@/components/mara/PixelArt";
import { sprite } from "@/components/mara/sprites";
import { CRUNCH_COLS, CRUNCH_LIVES, CRUNCH_ROWS, createCrunch, gobble, goodLeft, move, tick, type Crunch } from "@/lib/adventure/crunch";
import type { HeroId } from "@/lib/adventure/heroes";
import { HERO_PALETTES, heroSprite } from "./hero-art";

/** A Grumble: a cross little purple blob with horns. */
const GRUMBLE = sprite([
  "..k......k..",
  ".kpk....kpk.",
  ".kvvkkkkvvk.",
  "kvvvvvvvvvvk",
  "kvwwvvvvwwvk",
  "kvwekvvkewvk",
  "kvvvvvvvvvvk",
  "kvvkkkkkkvvk",
  "kvkwkwwkwkvk",
  "kvvvvvvvvvvk",
  ".kvvk..kvvk.",
  "..kk....kk..",
]);
const GRUMBLE_PALETTE = { k: "#2b1a33", v: "#8a5ac8", p: "#e0d0f0", w: "#ffffff", e: "#2b1a33" };

const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

/**
 * Number Crunch on screen: the rule, the grid of numbers, your hero and the
 * Grumbles. Arrow keys (or WASD) to walk, Space to gobble; on a phone, tap
 * a square to walk toward it and tap your own square to gobble.
 */
export function CrunchGame({ hero, onDone, onBack, note, busy }: { hero: HeroId | null; onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const [game, setGame] = useState<Crunch | null>(null);
  const reported = useRef(false);
  const playing = Boolean(game && !game.over);

  // Time moves on: the Grumbles walk.
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setGame((g) => (g ? tick(g, 0.1, Math.random) : g)), 100);
    return () => window.clearInterval(id);
  }, [playing]);

  // The end: report the score once.
  useEffect(() => {
    if (game?.over && !reported.current) {
      reported.current = true;
      onDone(game.score);
    }
  }, [game, onDone]);

  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      const d = KEYS[e.key];
      if (d) {
        e.preventDefault();
        setGame((g) => (g ? move(g, d[0], d[1]) : g));
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setGame((g) => (g ? gobble(g, Math.random) : g));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing]);

  const start = () => {
    reported.current = false;
    setGame(createCrunch(Math.random));
  };
  /** Tap a square: walk one step toward it, or gobble if it's yours. */
  const tapCell = (x: number, y: number) =>
    setGame((g) => {
      if (!g || g.over) return g;
      if (g.x === x && g.y === y) return gobble(g, Math.random);
      const dx = x - g.x;
      const dy = y - g.y;
      return Math.abs(dx) >= Math.abs(dy) ? move(g, Math.sign(dx), 0) : move(g, 0, Math.sign(dy));
    });
  const step = (dx: number, dy: number) => setGame((g) => (g ? move(g, dx, dy) : g));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        {game && (
          <span className="ml-auto flex items-center gap-3 text-ink">
            <span>Level {game.level}</span>
            <span>Score {game.score}</span>
            <span aria-label={`${game.lives} lives`}>{"❤️".repeat(Math.max(0, game.lives)) + "🖤".repeat(Math.max(0, CRUNCH_LIVES - game.lives))}</span>
          </span>
        )}
      </div>
      <div className="relative mx-auto w-full max-w-[560px]">
        <div className="mb-2 border-4 border-black bg-locked px-3 py-2 text-center font-display text-[12px] text-black">{game ? game.rule : "Number Crunch"}</div>
        <div className="grid gap-1 border-4 border-black bg-[#2f3b2a] p-1" style={{ gridTemplateColumns: `repeat(${CRUNCH_COLS}, minmax(0, 1fr))` }} role="grid" aria-label="Numbers">
          {Array.from({ length: CRUNCH_ROWS * CRUNCH_COLS }, (_, i) => {
            const x = i % CRUNCH_COLS;
            const y = Math.floor(i / CRUNCH_COLS);
            const cell = game?.cells[i];
            const here = game && game.x === x && game.y === y;
            const grumble = game?.grumbles.find((g) => g.x === x && g.y === y);
            return (
              <button
                key={i}
                type="button"
                role="gridcell"
                onClick={() => tapCell(x, y)}
                aria-label={`${cell && !cell.eaten ? cell.label : "empty"}${here ? ", you" : ""}${grumble ? ", a Grumble" : ""}`}
                className={`relative flex aspect-[6/5] items-center justify-center border-2 text-[17px] sm:text-[20px] ${here ? "border-locked bg-[#4a5a40]" : "border-black/40 bg-[#3a4834]"} text-[#f4ead6]`}
              >
                <span className={cell?.eaten ? "opacity-0" : ""}>{cell?.label ?? ""}</span>
                {here && hero && (
                  <span className={`absolute inset-0 flex items-end justify-center ${game.t < game.safeUntil ? "animate-pulse" : ""}`}>
                    <PixelArt art={heroSprite(hero)} palette={HERO_PALETTES[hero]} size={30} />
                  </span>
                )}
                {grumble && (
                  <span className="absolute inset-0 flex items-start justify-end p-0.5">
                    <PixelArt art={GRUMBLE} palette={GRUMBLE_PALETTE} size={26} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className={`mt-2 min-h-[1.5em] text-center text-[16px] ${game?.message?.good === false ? "text-[#c0392b]" : "text-ink-dim"}`} aria-live="polite">
          {game?.message?.text ?? (game ? `${goodLeft(game)} left to find` : "")}
        </p>
        {!playing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-4 text-center">
            {game?.over && <p className="font-display text-[12px] text-white">Score {game.score}</p>}
            {game?.over && <p className="text-white">{busy ? "Saving…" : (note ?? "")}</p>}
            {!game && (
              <p className="max-w-sm text-[16px] text-white">
                Gobble every number that fits the rule. A wrong one costs a life, and so does a Grumble. Clear the grid to go up a level.
              </p>
            )}
            <Button variant="join" onClick={start}>
              {game ? "Play again" : "Start"}
            </Button>
            {!game && <p className="text-[15px] text-white">Arrow keys to walk, Space to gobble; or tap a square to walk to it, and tap your own square to gobble.</p>}
          </div>
        )}
      </div>
      <div className="mx-auto grid w-48 grid-cols-3 gap-1 sm:hidden">
        <span />
        <IconButton icon="up" label="Up" onClick={() => step(0, -1)} />
        <span />
        <IconButton icon="left" label="Left" onClick={() => step(-1, 0)} />
        <Button size="sm" variant="join" onClick={() => setGame((g) => (g ? gobble(g, Math.random) : g))}>
          Eat
        </Button>
        <IconButton icon="right" label="Right" onClick={() => step(1, 0)} />
        <span />
        <IconButton icon="down" label="Down" onClick={() => step(0, 1)} />
        <span />
      </div>
    </div>
  );
}

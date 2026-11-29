"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { SNAKE_SIZE, advance, createMemory, createSnake, flip, memoryScore, snakeDelay, turn, type Dir, type Memory, type Snake } from "@/lib/adventure/minigames";
import type { PlayerState } from "@/lib/adventure/state";

type Game = "snake" | "memory";

/**
 * Training: games played alone that raise particular attributes. Pick one,
 * play, and the result is added to your hero (and the village's coins).
 */
export function Training({ player, onResult, busy }: { player: PlayerState; onResult: (game: Game, score: number) => Promise<string | null>; busy: boolean }) {
  const [game, setGame] = useState<Game | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const finish = async (which: Game, score: number) => {
    const line = await onResult(which, score);
    setNote(line);
  };

  if (game === "snake") return <SnakeGame onDone={(score) => void finish("snake", score)} onBack={() => setGame(null)} note={note} busy={busy} />;
  if (game === "memory") return <MemoryGame onDone={(score) => void finish("memory", score)} onBack={() => setGame(null)} note={note} busy={busy} />;

  return (
    <div className="space-y-3">
      <p className="text-ink-dim">Play on your own to train your hero. Each game trains two attributes; training also earns XP and coins.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        <li>
          <button type="button" className="slot flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3" onClick={() => { setNote(null); setGame("snake"); }}>
            <span className="text-[30px]" aria-hidden="true">🐍</span>
            <span className="min-w-0 flex-1">
              <span className="block text-ink">Snake</span>
              <span className="block text-[16px] text-ink-dim">Trains 💨 Fast and ⛏️ Hard-working{player.best.snake ? ` · best ${player.best.snake}` : ""}</span>
            </span>
          </button>
        </li>
        <li>
          <button type="button" className="slot flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3" onClick={() => { setNote(null); setGame("memory"); }}>
            <span className="text-[30px]" aria-hidden="true">🃏</span>
            <span className="min-w-0 flex-1">
              <span className="block text-ink">Memory</span>
              <span className="block text-[16px] text-ink-dim">Trains 🧠 Clever and ⚙️ Inventive{player.best.memory ? ` · best ${player.best.memory}` : ""}</span>
            </span>
          </button>
        </li>
      </ul>
      <p className="text-[16px] text-ink-faint">More games are on the way.</p>
    </div>
  );
}

// --- Snake ------------------------------------------------------------------

const KEYS: Record<string, Dir> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

function SnakeGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const [game, setGame] = useState<Snake | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const playing = Boolean(game && !game.over);

  // One step at a time, quicker as the snake grows.
  useEffect(() => {
    if (!game || game.over) return;
    const id = window.setTimeout(() => {
      const next = advance(game);
      setGame(next);
      if (next.over) onDone(next.score);
    }, snakeDelay(game.score));
    return () => window.clearTimeout(id);
  }, [game, onDone]);

  // Arrow keys (and WASD) steer.
  useEffect(() => {
    if (!playing) return;
    const onKey = (event: KeyboardEvent) => {
      const dir = KEYS[event.key];
      if (!dir) return;
      event.preventDefault();
      setGame((g) => (g ? turn(g, dir) : g));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing]);

  // Draw.
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !game) return;
    const cell = 20;
    ctx.fillStyle = "#2f3b2a";
    ctx.fillRect(0, 0, SNAKE_SIZE * cell, SNAKE_SIZE * cell);
    ctx.fillStyle = "#364430";
    for (let y = 0; y < SNAKE_SIZE; y++) for (let x = (y % 2); x < SNAKE_SIZE; x += 2) ctx.fillRect(x * cell, y * cell, cell, cell);
    ctx.fillStyle = "#e9b949";
    ctx.fillRect(game.food.x * cell + 5, game.food.y * cell + 5, cell - 10, cell - 10);
    game.body.forEach((b, i) => {
      ctx.fillStyle = i === 0 ? "#9be36a" : "#6bbf59";
      ctx.fillRect(b.x * cell + 1, b.y * cell + 1, cell - 2, cell - 2);
    });
    const head = game.body[0];
    ctx.fillStyle = "#1d2419";
    ctx.fillRect(head.x * cell + 6, head.y * cell + 6, 3, 3);
    ctx.fillRect(head.x * cell + 11, head.y * cell + 6, 3, 3);
  }, [game]);

  const steer = (dir: Dir) => setGame((g) => (g ? turn(g, dir) : g));
  const onPointerDown = (e: ReactPointerEvent) => (swipe.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e: ReactPointerEvent) => {
    const from = swipe.current;
    swipe.current = null;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return;
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-ink">Score {game?.score ?? 0}</span>
      </div>
      <div className="relative mx-auto w-full max-w-[420px]">
        <canvas
          ref={canvas}
          width={SNAKE_SIZE * 20}
          height={SNAKE_SIZE * 20}
          className="pixelated block aspect-square w-full touch-none border-2 border-black"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          aria-label="Snake"
        />
        {!playing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 p-4 text-center">
            {game?.over && <p className="font-display text-[12px] text-white">Score {game.score}</p>}
            {game?.over && <p className="text-white">{busy ? "Saving…" : (note ?? "")}</p>}
            <Button variant="join" onClick={() => setGame(createSnake(Math.floor(Math.random() * 1e9)))}>
              {game ? "Play again" : "Start"}
            </Button>
            {!game && <p className="text-[16px] text-white">Arrow keys or swipe to steer.</p>}
          </div>
        )}
      </div>
      {/* buttons to steer on a phone */}
      <div className="mx-auto grid w-40 grid-cols-3 gap-1 sm:hidden">
        <span />
        <IconButton icon="up" label="Up" onClick={() => steer("up")} />
        <span />
        <IconButton icon="left" label="Left" onClick={() => steer("left")} />
        <IconButton icon="down" label="Down" onClick={() => steer("down")} />
        <IconButton icon="right" label="Right" onClick={() => steer("right")} />
      </div>
    </div>
  );
}

// --- Memory -----------------------------------------------------------------

function MemoryGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const [game, setGame] = useState<Memory | null>(null);

  // Two cards that don't match turn back over after a moment.
  useEffect(() => {
    if (!game) return;
    const open = game.cards.filter((c) => c.open && !c.matched);
    if (open.length < 2) return;
    const id = window.setTimeout(() => setGame((g) => (g ? { ...g, cards: g.cards.map((c) => (c.matched ? c : { ...c, open: false })) } : g)), 800);
    return () => window.clearTimeout(id);
  }, [game]);

  const pick = (index: number) => {
    if (!game) return;
    const next = flip(game, index);
    setGame(next);
    if (next.over && !game.over) onDone(memoryScore(next));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-ink">Tries {game?.tries ?? 0}</span>
      </div>
      {!game ? (
        <div className="slot px-3 py-6 text-center">
          <p className="mb-3 text-ink-dim">Turn over two cards at a time to find the pairs. Fewer tries, better score.</p>
          <Button variant="join" onClick={() => setGame(createMemory(Math.floor(Math.random() * 1e9)))}>
            Start
          </Button>
        </div>
      ) : (
        <>
          <ul className="mx-auto grid max-w-[420px] grid-cols-4 gap-2" aria-label="Cards">
            {game.cards.map((c, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => pick(i)}
                  disabled={c.open || c.matched}
                  aria-label={c.open || c.matched ? c.face : "Hidden card"}
                  className={`tile flex aspect-square w-full items-center justify-center text-[30px] ${c.matched ? "tile-join" : c.open ? "" : "tile-dark"}`}
                >
                  {c.open || c.matched ? c.face : ""}
                </button>
              </li>
            ))}
          </ul>
          {game.over && (
            <div className="text-center">
              <p className="font-display text-[12px] text-ink">Score {memoryScore(game)}</p>
              <p className="text-ink-dim">{busy ? "Saving…" : (note ?? "")}</p>
              <Button variant="join" className="mt-2" onClick={() => setGame(createMemory(Math.floor(Math.random() * 1e9)))}>
                Play again
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import {
  NBACK_MATCHES,
  NBACK_TURN_MS,
  SNAKE_SIZE,
  advance,
  createNBack,
  createSnake,
  nbackResult,
  nextTurn,
  press,
  snakeDelay,
  turn,
  type Dir,
  type NBack,
  type NBackKind,
  type NBackTurn,
  type Snake,
} from "@/lib/adventure/minigames";
import type { PlayerState } from "@/lib/adventure/state";

type Game = "snake" | "nback";

/**
 * Training: games played alone that raise particular attributes. Pick one,
 * play, and the result is added to your hero (and the village's coins).
 */
export function Training({
  player,
  onResult,
  busy,
}: {
  player: PlayerState;
  onResult: (game: Game, score: number, level?: number) => Promise<string | null>;
  busy: boolean;
}) {
  const [game, setGame] = useState<Game | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const finish = async (which: Game, score: number, level?: number) => {
    const line = await onResult(which, score, level);
    setNote(line);
  };

  if (game === "snake") return <SnakeGame onDone={(score) => void finish("snake", score)} onBack={() => setGame(null)} note={note} busy={busy} />;
  if (game === "nback")
    return <NBackGame level={player.nback} onDone={(score, next) => void finish("nback", score, next)} onBack={() => setGame(null)} note={note} busy={busy} />;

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
          <button type="button" className="slot flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3" onClick={() => { setNote(null); setGame("nback"); }}>
            <span className="text-[30px]" aria-hidden="true">🎧</span>
            <span className="min-w-0 flex-1">
              <span className="block text-ink">Dual N-Back</span>
              <span className="block text-[16px] text-ink-dim">
                Trains 🧠 Clever and ⚙️ Inventive · {player.nback}-back{player.best.nback ? ` · best ${player.best.nback}` : ""}
              </span>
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

// --- Dual N-Back --------------------------------------------------------------

/** The grid's squares for positions 0–7 (square 4 is the middle, where a letter shows when it isn't said). */
const CELLS = [0, 1, 2, 3, 5, 6, 7, 8];

function NBackGame({
  level,
  onDone,
  onBack,
  note,
  busy,
}: {
  level: number;
  onDone: (score: number, next: number) => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const [game, setGame] = useState<NBack | null>(null);
  /** The turn whose square is lit (it goes out after a moment). */
  const [litIndex, setLitIndex] = useState(-1);
  const [canSpeak] = useState(() => typeof window !== "undefined" && "speechSynthesis" in window);
  const [sound, setSound] = useState(canSpeak);
  const turns = useRef<NBackTurn[]>([]);
  const reported = useRef<NBack | null>(null);
  const running = Boolean(game && !game.over);
  const index = game?.index ?? -1;
  const result = game?.over ? nbackResult(game) : null;
  const turn = game && running && index >= 0 ? game.turns[index] : null;
  const lit = turn && litIndex === index ? turn : null;

  const say = useCallback(
    (words: string, volume = 1) => {
      if (!sound || !canSpeak) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(words);
        u.volume = volume;
        window.speechSynthesis.speak(u);
      } catch {
        // No voice: the letters can be shown instead.
      }
    },
    [sound, canSpeak],
  );

  // A new turn every three seconds: the square lights up and the letter is said.
  useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(
      () => {
        const next = index + 1;
        setGame((g) => (g ? nextTurn(g) : g));
        if (next < turns.current.length) {
          setLitIndex(next);
          say(turns.current[next].letter);
        }
      },
      index < 0 ? 1200 : NBACK_TURN_MS,
    );
    return () => window.clearTimeout(id);
  }, [running, index, say]);

  // The square goes out after a moment.
  useEffect(() => {
    if (litIndex < 0) return;
    const id = window.setTimeout(() => setLitIndex(-1), 700);
    return () => window.clearTimeout(id);
  }, [litIndex]);

  // At the end of a round, its score is saved (once).
  useEffect(() => {
    if (!game?.over || reported.current === game) return;
    reported.current = game;
    const r = nbackResult(game);
    onDone(r.score, r.next);
  }, [game, onDone]);

  const hit = useCallback((kind: NBackKind) => setGame((g) => (g ? press(g, kind) : g)), []);

  // A for Position, L for Sound.
  useEffect(() => {
    if (!running) return;
    const onKey = (event: KeyboardEvent) => {
      const kind = event.key === "a" || event.key === "A" ? "position" : event.key === "l" || event.key === "L" ? "letter" : null;
      if (!kind) return;
      event.preventDefault();
      hit(kind);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, hit]);

  // No talking after leaving.
  useEffect(() => () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  const start = (n: number) => {
    const g = createNBack(Math.floor(Math.random() * 1e9), n);
    turns.current = g.turns;
    say("Ready"); // also lets a phone speak the letters that follow
    setLitIndex(-1);
    setGame(g);
  };

  const n = result ? result.next : (game?.n ?? level);
  const buttonTone = (kind: NBackKind) => {
    if (!game || !turn || !game.pressed[index][kind]) return "tile-dark";
    return turn.match[kind] ? "tile-join" : "tile-danger";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-ink">
          {game?.n ?? level}-back{running && index >= 0 ? ` · turn ${index + 1} of ${game!.turns.length}` : ""}
        </span>
      </div>

      {!running && (
        <div className="slot space-y-3 px-3 py-4 text-center">
          {result ? (
            <>
              <p className="font-display text-[12px] text-ink">
                {result.percent}% · score {result.score}
              </p>
              <p className="text-ink-dim">
                Squares {result.hits.position} of {NBACK_MATCHES} · {sound ? "Sounds" : "Letters"} {result.hits.letter} of {NBACK_MATCHES}
                {result.wrong > 0 ? ` · ${result.wrong} wrong press${result.wrong === 1 ? "" : "es"}` : ""}
              </p>
              <p className="text-ink">
                {result.next > game!.n ? `Well done! Next round: ${result.next}-back.` : result.next < game!.n ? `Next round: ${result.next}-back, one step easier.` : `Next round: ${result.next}-back again.`}
              </p>
              <p className="text-ink-dim">{busy ? "Saving…" : (note ?? "")}</p>
            </>
          ) : (
            <p className="text-ink-dim">
              Every three seconds a square lights up and a letter is {sound ? "said" : "shown in the middle"}. Press <span className="text-ink">Position</span> when the
              square is where it was {n} turn{n === 1 ? "" : "s"} before, and <span className="text-ink">{sound ? "Sound" : "Letter"}</span> when the letter is the one
              from {n} turn{n === 1 ? "" : "s"} before. Sometimes both, often neither. About a minute.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button variant="join" onClick={() => start(n)}>
              {result ? "Play again" : "Start"}
            </Button>
            {canSpeak && (
              <Button variant="dark" size="sm" onClick={() => setSound((s) => !s)} aria-pressed={!sound}>
                {sound ? "🔊 Letters said out loud" : "🔤 Letters shown"}
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-[300px] grid-cols-3 gap-2" aria-hidden={!running}>
        {Array.from({ length: 9 }, (_, cell) => (
          <div
            key={cell}
            className={`flex aspect-square items-center justify-center border-2 border-black font-display text-[22px] ${
              lit && CELLS[lit.position] === cell ? "bg-free" : cell === 4 ? "bg-panel" : "bg-panel-2"
            }`}
          >
            {cell === 4 && lit && !sound ? lit.letter : ""}
          </div>
        ))}
      </div>

      {running && (
        <div className="mx-auto grid max-w-[300px] grid-cols-2 gap-2">
          <button type="button" className={`btn tile ${buttonTone("position")} py-4`} onClick={() => hit("position")}>
            Position <span className="hidden text-ink-faint sm:inline">(A)</span>
          </button>
          <button type="button" className={`btn tile ${buttonTone("letter")} py-4`} onClick={() => hit("letter")}>
            {sound ? "Sound" : "Letter"} <span className="hidden text-ink-faint sm:inline">(L)</span>
          </button>
        </div>
      )}
    </div>
  );
}

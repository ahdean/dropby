"use client";

import { lookOf } from "@/lib/adventure/looks";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { DefenseGame } from "./DefenseGame";
import { MAPS as TD_MAPS } from "@/lib/adventure/defense";
import { ANT_LEVELS } from "@/lib/adventure/ants";
import { FLOCK_LEVELS, FLOCK_QUESTS } from "@/lib/adventure/flock";
import { BATTLE_LEVELS } from "@/lib/adventure/battle-data";
import { WisdomCards } from "./WisdomCards";
import { CrunchGame } from "./CrunchGame";
import { WildGame } from "./WildGame";
import { TrailGame } from "./TrailGame";
import { SiegeGame } from "./SiegeGame";
import { AntGame } from "./AntGame";
import { FlockGame } from "./FlockGame";
import { ATTRIBUTES } from "@/lib/adventure/attributes";
import { GAMES, type GameId } from "@/lib/adventure/games";
import { deck as wisdomDeck, roundScore, type DeckId } from "@/lib/adventure/wisdom";
import { Button, IconButton } from "@/components/ui/Button";
import {
  NBACK_MATCHES,
  NBACK_MAX,
  NBACK_MIN,
  NBACK_PASS,
  NBACK_TURN_MS,
  SNAKE_SIZE,
  advance,
  createNBack,
  createSnake,
  nbackResult,
  nextTurn,
  press,
  snakeDelay,
  spokenLetter,
  turn,
  type Dir,
  type NBack,
  type NBackKind,
  type NBackTurn,
  type Snake,
} from "@/lib/adventure/minigames";
import { oneOf, useRemembered } from "@/lib/remember";
import type { PlayerState } from "@/lib/adventure/state";

type Extra = { level?: number; deck?: DeckId; right?: number; map?: number; won?: boolean; track?: "quest" | "battle" };

/** The games that can be played so far (the rest of GAMES are on the way). */
const PLAYABLE: GameId[] = ["snake", "nback", "td", "cards", "crunch", "lake", "trail", "siege", "ants", "flock"];

/** Games put away for now: not listed (their rules and screens are kept, to bring back later). */
const HIDDEN: GameId[] = ["trail", "crunch", "siege"];
const SHOWN = GAMES.filter((g) => !HIDDEN.includes(g.id));

const noSubscribe = () => () => {};

/**
 * Training: games played alone that raise particular attributes. Pick one,
 * play, and the result is added to your hero (and the village's coins and
 * resources).
 */
export function Training({
  player,
  onResult,
  busy,
}: {
  player: PlayerState;
  onResult: (game: GameId, score: number, extra?: Extra) => Promise<string | null>;
  busy: boolean;
}) {
  // (a refresh comes back to the same game, to start a new round of it)
  const [game, setGame] = useRemembered<GameId | null>("training", null, { read: oneOf(SHOWN.map((g) => g.id)) });
  const [note, setNote] = useState<string | null>(null);

  const finish = async (which: GameId, score: number, extra?: Extra) => {
    const line = await onResult(which, score, extra);
    setNote(line);
  };
  const back = () => setGame(null);

  if (game === "snake") return <SnakeGame onDone={(score) => void finish("snake", score)} onBack={back} note={note} busy={busy} />;
  if (game === "nback")
    return (
      <NBackGame
        level={player.nback}
        open={player.nbackOpen ?? player.nback}
        onDone={(score, next, played, percent) => void finish("nback", score, { level: next, map: played, right: percent })}
        onBack={back}
        note={note}
        busy={busy}
      />
    );
  if (game === "td") return <DefenseGame opened={player.tdMaps ?? 0} onDone={(score, map, won) => void finish("td", score, { map, won })} onBack={back} note={note} busy={busy} />;
  if (game === "crunch") return <CrunchGame look={lookOf(player)} onDone={(score) => void finish("crunch", score)} onBack={back} note={note} busy={busy} />;
  if (game === "lake") return <WildGame onDone={(score) => void finish("lake", score)} onBack={back} note={note} busy={busy} />;
  if (game === "trail") return <TrailGame onDone={(score) => void finish("trail", score)} onBack={back} note={note} busy={busy} />;
  if (game === "siege") return <SiegeGame onDone={(score) => void finish("siege", score)} onBack={back} note={note} busy={busy} />;
  if (game === "ants") return <AntGame opened={player.antLevels ?? 0} onDone={(score, level, won) => void finish("ants", score, { map: level, won })} onBack={back} note={note} busy={busy} />;
  if (game === "flock")
    return (
      <FlockGame
        opened={player.flockLevels ?? 0}
        quests={player.flockQuests ?? 0}
        battles={player.battleLevels ?? 0}
        onDone={(score, level, won, track) => void finish("flock", score, level === null ? undefined : { map: level, won, track })}
        onBack={back}
        note={note}
        busy={busy}
      />
    );
  if (game === "cards")
    return (
      <WisdomCards
        bests={player.decks}
        onDone={(deck, right) => {
          setNote(null);
          void finish("cards", roundScore(wisdomDeck(deck), right), { deck, right });
        }}
        onBack={back}
        note={note}
        busy={busy}
      />
    );

  const kinds = [...new Set(SHOWN.map((g) => g.kind))];
  return (
    <div className="space-y-3">
      <p className="text-ink-dim">Play on your own to train. Each game trains two attributes, and earns XP, money and resources for the village (your partner gets a share of the XP).</p>
      {kinds.map((kind) => (
        <section key={kind} aria-label={kind}>
          <div className="label">{kind}</div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SHOWN.filter((g) => g.kind === kind).map((g) => {
              const ready = PLAYABLE.includes(g.id);
              const trains = Object.keys(g.trains).map((id) => {
                const a = ATTRIBUTES.find((x) => x.id === id)!;
                return `${a.emoji} ${a.name}`;
              });
              const best = player.best[g.id];
              const extra = g.id === "nback" ? ` · ${player.nbackOpen ?? player.nback} of ${NBACK_MAX} levels open` : g.id === "cards" ? ` · ${Object.values(player.decks).filter((n) => (n ?? 0) >= 8).length} decks mastered` : g.id === "td" ? ` · ${(player.tdMaps ?? 0) + 1} of ${TD_MAPS.length} maps open` : g.id === "ants" ? ` · ${(player.antLevels ?? 0) + 1} of ${ANT_LEVELS.length} levels open` : g.id === "flock" ? ` · Survivor ${(player.flockLevels ?? 0) + 1}/${FLOCK_LEVELS.length} · quests ${(player.flockQuests ?? 0) + 1}/${FLOCK_QUESTS.length} · battles ${(player.battleLevels ?? 0) + 1}/${BATTLE_LEVELS.length}` : "";
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    disabled={!ready}
                    className={`slot flex w-full items-center gap-3 px-3 py-3 text-left ${ready ? "hover:bg-panel-3" : "opacity-60"}`}
                    onClick={() => {
                      setNote(null);
                      setGame(g.id);
                    }}
                  >
                    <span className="text-[30px]" aria-hidden="true">
                      {g.emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-ink">{g.name}</span>
                      <span className="block text-[15px] text-ink-dim">{g.blurb}</span>
                      <span className="block text-[14px] text-ink-faint">
                        {ready ? `Trains ${trains.join(" and ")}${extra}${best ? ` · best ${best}` : ""}` : "Coming soon"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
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

/** The grid's squares for positions 0–7 (square 4, the middle, is never lit). */
const CELLS = [0, 1, 2, 3, 5, 6, 7, 8];

const canSpeakNow = () => typeof window !== "undefined" && "speechSynthesis" in window;

function NBackGame({
  level,
  open,
  onDone,
  onBack,
  note,
  busy,
}: {
  /** The level suggested for the next round. */
  level: number;
  /** The highest level open (passing it opens the next). */
  open: number;
  /** The score, the level for next time, the level played and the percent scored. */
  onDone: (score: number, next: number, played: number, percent: number) => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const [game, setGame] = useState<NBack | null>(null);
  /** The turn whose square is lit (it goes out after a moment). */
  const [litIndex, setLitIndex] = useState(-1);
  const [paused, setPaused] = useState(false);
  /** A level picked with − and +; otherwise the suggested one. */
  const [picked, setPicked] = useState<number | null>(null);
  const canSpeak = useSyncExternalStore(noSubscribe, canSpeakNow, () => true);
  const turns = useRef<NBackTurn[]>([]);
  const reported = useRef<NBack | null>(null);
  const running = Boolean(game && !game.over);
  const index = game?.index ?? -1;
  const result = game?.over ? nbackResult(game) : null;
  const turn = game && running && index >= 0 ? game.turns[index] : null;
  const lit = turn && litIndex === index && !paused ? turn : null;
  const n = Math.min(open, picked ?? (result ? result.next : level));

  const say = useCallback((words: string) => {
    if (!canSpeakNow()) return;
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(words));
    } catch {
      // No voice available: nothing to say it with.
    }
  }, []);

  // A new turn every three seconds (unless paused): the square lights up and the letter is said.
  useEffect(() => {
    if (!running || paused) return;
    const id = window.setTimeout(
      () => {
        const next = index + 1;
        setGame((g) => (g ? nextTurn(g) : g));
        if (next < turns.current.length) {
          setLitIndex(next);
          say(spokenLetter(turns.current[next].letter));
        }
      },
      index < 0 ? 1200 : NBACK_TURN_MS,
    );
    return () => window.clearTimeout(id);
  }, [running, paused, index, say]);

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
    onDone(r.score, r.next, game.n, r.percent);
  }, [game, onDone]);

  const hit = useCallback((kind: NBackKind) => setGame((g) => (g ? press(g, kind) : g)), []);

  const pause = useCallback(() => {
    setPaused(true);
    setLitIndex(-1);
    if (canSpeakNow()) window.speechSynthesis.cancel();
  }, []);

  // A for Position, L for Sound, P to pause.
  useEffect(() => {
    if (!running) return;
    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      if (key === "p") {
        event.preventDefault();
        if (paused) setPaused(false);
        else pause();
        return;
      }
      if (paused) return;
      const kind = key === "a" ? "position" : key === "l" ? "letter" : null;
      if (!kind) return;
      event.preventDefault();
      hit(kind);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, paused, hit, pause]);

  // Switching away from the page pauses the round.
  useEffect(() => {
    if (!running) return;
    const onHide = () => document.hidden && pause();
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [running, pause]);

  // No talking after leaving.
  useEffect(
    () => () => {
      if (canSpeakNow()) window.speechSynthesis.cancel();
    },
    [],
  );

  const start = () => {
    const g = createNBack(Math.floor(Math.random() * 1e9), n);
    turns.current = g.turns;
    say("Ready"); // also lets a phone speak the letters that follow
    setLitIndex(-1);
    setPaused(false);
    setPicked(null);
    setGame(g);
  };

  const buttonTone = (kind: NBackKind) => {
    if (!game || !turn || !game.pressed[index][kind]) return "tile-dark";
    return turn.match[kind] ? "tile-join" : "tile-danger";
  };

  const steps = (k: number) => `${k} turn${k === 1 ? "" : "s"}`;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-ink">
          {running ? game!.n : n}-back{running && index >= 0 ? ` · turn ${index + 1} of ${game!.turns.length}` : ""}
        </span>
        {running && (
          <Button size="sm" variant="dark" onClick={() => (paused ? setPaused(false) : pause())} aria-pressed={paused}>
            {paused ? "▶ Resume" : "❚❚ Pause"}
          </Button>
        )}
      </div>

      {!running && (
        <div className="slot space-y-3 px-3 py-4">
          {result && (
            <div className="space-y-1 text-center">
              <p className="font-display text-[12px] text-ink">
                {result.percent}% · {result.score} points
              </p>
              <p className="text-ink-dim">
                Squares {result.hits.position} of {NBACK_MATCHES} · Sounds {result.hits.letter} of {NBACK_MATCHES}
                {result.wrong > 0 ? ` · ${result.wrong} wrong press${result.wrong === 1 ? "" : "es"}` : ""}
              </p>
              <p className="text-ink">
                {result.passed
                  ? game!.n >= NBACK_MAX
                    ? `Passed ${game!.n}-back, the top level!`
                    : `Passed ${game!.n}-back! ${game!.n + 1 <= open ? `On to ${game!.n + 1}-back.` : `${game!.n + 1}-back opens once this is saved.`}`
                  : `${NBACK_PASS}% passes ${game!.n}-back. ${result.next < game!.n ? `Try ${result.next}-back, one step easier, or again.` : "Try again!"}`}
              </p>
              <p className="text-ink-dim">{busy ? "Saving…" : (note ?? "")}</p>
            </div>
          )}

          <details open={!result} className="text-ink-dim">
            <summary className="cursor-pointer text-ink">How to play</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[17px]">
              <li>Turn your sound on. Every three seconds a square lights up on the grid and a letter is said out loud.</li>
              <li>
                Press <span className="text-ink">Position</span> (or A) when the square lights up in the same place as {steps(n)} before.
              </li>
              <li>
                Press <span className="text-ink">Sound</span> (or L) when you hear the same letter as {steps(n)} before.
              </li>
              <li>Sometimes both match, sometimes one, often neither: then press nothing.</li>
              <li>
                Example at 2-back: you hear &ldquo;see, tee, see&rdquo;. The third letter matches the one two turns before, so press Sound.
              </li>
              <li>
                Each match you catch scores {n} point{n === 1 ? "" : "s"} at {n}-back (a wrong press loses as many), so higher levels score more.
                A round is {20 + n} turns, about a minute; ❚❚ Pause (or P) stops it.
              </li>
              <li>
                The levels open one at a time: get {NBACK_PASS}% (matches caught, out of matches and wrong presses) at your highest level to open the next. Any level you&apos;ve opened can be played again.
              </li>
            </ol>
          </details>

          {canSpeak ? (
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-center text-[15px] text-ink-dim">
                  Level: {open} of {NBACK_MAX} open · {NBACK_PASS}% passes
                </p>
                <div className="flex justify-center gap-1" role="radiogroup" aria-label="Level">
                  {Array.from({ length: NBACK_MAX - NBACK_MIN + 1 }, (_, i) => i + NBACK_MIN).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={k === n}
                      aria-label={k > open ? `${k}-back: pass ${k - 1}-back to open it` : `${k}-back`}
                      title={k > open ? `Pass ${k - 1}-back to open` : `${k}-back`}
                      disabled={k > open}
                      onClick={() => setPicked(k)}
                      className={`tile h-10 w-8 text-[15px] ${k === n ? "tile-locked" : "tile-dark"} ${k > open ? "opacity-50" : ""}`}
                    >
                      {k > open ? "🔒" : k}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-center">
                <Button variant="join" onClick={start}>
                  {result ? "Play again" : "Start"} {n}-back
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-locked">Dual N-Back needs sound, and this browser can&apos;t speak the letters. Try Chrome or Safari.</p>
          )}
        </div>
      )}

      <div className="relative mx-auto w-full max-w-[300px]">
        <div className="grid grid-cols-3 gap-2" aria-hidden={!running}>
          {Array.from({ length: 9 }, (_, cell) => (
            <div
              key={cell}
              className={`aspect-square border-2 border-black ${lit && CELLS[lit.position] === cell ? "bg-free" : cell === 4 ? "bg-panel" : "bg-panel-2"}`}
            />
          ))}
        </div>
        {running && paused && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60">
            <p className="font-display text-[12px] text-white">Paused</p>
            <Button variant="join" onClick={() => setPaused(false)}>
              ▶ Resume
            </Button>
          </div>
        )}
      </div>

      {running && (
        <div className="mx-auto grid max-w-[300px] grid-cols-2 gap-2">
          <button type="button" disabled={paused} className={`btn tile ${buttonTone("position")} py-4`} onClick={() => hit("position")}>
            Position <span className="hidden text-ink-faint sm:inline">(A)</span>
          </button>
          <button type="button" disabled={paused} className={`btn tile ${buttonTone("letter")} py-4`} onClick={() => hit("letter")}>
            Sound <span className="hidden text-ink-faint sm:inline">(L)</span>
          </button>
        </div>
      )}
    </div>
  );
}

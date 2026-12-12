"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DECKS, MASTERY, ROUND, choices, dealRound, deckTree, deck as deckOf, mastered, readMore, roundScore, whyLocked, type Card, type DeckBests, type DeckId } from "@/lib/adventure/wisdom";
import { WisdomPic } from "./WisdomPic";

/** What this device remembers of each deck: cards missed last time (they come back first) and cards seen. */
const historyKey = (id: DeckId) => `wheet-wisdom:${id}`;
function readHistory(id: DeckId): { missed: string[]; seen: string[] } {
  try {
    const raw = JSON.parse(localStorage.getItem(historyKey(id)) ?? "{}");
    return { missed: Array.isArray(raw.missed) ? raw.missed : [], seen: Array.isArray(raw.seen) ? raw.seen : [] };
  } catch {
    return { missed: [], seen: [] };
  }
}
function writeHistory(id: DeckId, value: { missed: string[]; seen: string[] }) {
  try {
    localStorage.setItem(historyKey(id), JSON.stringify(value));
  } catch {
    // Not kept: the next round is just more random.
  }
}

const LETTERS = ["A", "B", "C", "D"];

interface Round {
  deck: DeckId;
  cards: Card[];
  options: string[][];
  at: number;
  /** The answer picked for each card so far. */
  picked: (string | null)[];
}

/**
 * Wisdom Cards: pick a deck from the tree, answer ten flashcards, and turn
 * each over to learn the answer. Eight right masters a deck and opens the
 * ones that grow from it.
 */
export function WisdomCards({
  bests,
  onDone,
  onBack,
  note,
  busy,
}: {
  bests: DeckBests;
  onDone: (deck: DeckId, right: number) => void;
  onBack: () => void;
  note: string | null;
  busy: boolean;
}) {
  const [round, setRound] = useState<Round | null>(null);

  const start = (id: DeckId) => {
    const random = Math.random;
    const cards = dealRound(deckOf(id), random, readHistory(id));
    setRound({ deck: id, cards, options: cards.map((c) => choices(c, random)), at: 0, picked: cards.map(() => null) });
  };

  if (!round) return <DeckTree bests={bests} onBack={onBack} onPick={start} />;
  return <Play round={round} setRound={setRound} bests={bests} onDone={onDone} onAgain={() => start(round.deck)} onDecks={() => setRound(null)} note={note} busy={busy} />;
}

/** The tree's shape (it never changes), and its sizes on screen in pixels. */
const TREE = deckTree();
const COL_W = 104;
const NODE_W = 84;
const ROW_H = 58;
const NODE_H = 50;
const TREE_W = TREE.cols * COL_W - (COL_W - NODE_W);
const TREE_H = Math.ceil((TREE.rows - 1) * ROW_H + NODE_H);
const at = (id: DeckId) => ({ x: TREE.spots[id].col * COL_W, y: Math.round(TREE.spots[id].row * ROW_H) });
/**
 * The line from a deck to one that grows from it: a curve across the gap
 * between columns, or, when it skips columns, along a gap between the decks
 * it passes (so it never seems to join them).
 */
function branchPath(from: DeckId, to: DeckId): string {
  const a = at(from);
  const b = at(to);
  const x1 = a.x + NODE_W;
  const y1 = a.y + NODE_H / 2;
  const x2 = b.x;
  const y2 = b.y + NODE_H / 2;
  const gap = COL_W - NODE_W;
  const curve = (xa: number, ya: number, xb: number, yb: number) => `C ${(xa + xb) / 2} ${ya}, ${(xa + xb) / 2} ${yb}, ${xb} ${yb}`;
  const [ca, cb] = [TREE.spots[from].col, TREE.spots[to].col];
  if (cb - ca < 2) return `M ${x1} ${y1} ${curve(x1, y1, x2, y2)}`;
  // A level that's clear of every deck in the columns passed, as near the end as can be.
  const boxes = DECKS.filter((d) => TREE.spots[d.id].col > ca && TREE.spots[d.id].col < cb).map((d) => at(d.id).y);
  const clear = (y: number) => boxes.every((top) => y < top - 3 || y > top + NODE_H + 3);
  let lane = y2;
  for (let k = 0; k < TREE_H; k++) {
    if (clear(y2 + k)) {
      lane = y2 + k;
      break;
    }
    if (clear(y2 - k)) {
      lane = y2 - k;
      break;
    }
  }
  const into = (ca + 1) * COL_W;
  const outOf = cb * COL_W - gap;
  return `M ${x1} ${y1} ${curve(x1, y1, into, lane)} L ${outOf} ${lane} ${curve(outOf, lane, x2, y2)}`;
}

const BRANCH_PATHS: Record<string, string> = Object.fromEntries(DECKS.flatMap((d) => d.needs.map((n) => [`${n}>${d.id}`, branchPath(n, d.id)])));
/** A deck's name, with soft hyphens where long words can break (Thermo-dynamics), for the narrow tiles. */
const breakable = (name: string) => name.replace(/\B(dynamics|statistics|graphy|ology|chemistry)\b/g, "\u00AD$1");

/** Points a right answer is worth in each column. */
const COLUMN_WORTH = Array.from({ length: TREE.cols }, (_, c) => Math.max(...DECKS.filter((d) => TREE.spots[d.id].col === c).map((d) => d.worth)));

/**
 * The decks as a tree growing left to right, from General Knowledge I at its
 * root: each deck sits level with the decks it grows from, and lines join
 * them (green once the deck they grow from is mastered). Tap a deck to play
 * it; tap a locked one to see what opens it.
 */
function DeckTree({ bests, onBack, onPick }: { bests: DeckBests; onBack: () => void; onPick: (id: DeckId) => void }) {
  const [peek, setPeek] = useState<DeckId | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const done = DECKS.filter((d) => mastered(bests, d.id)).length;

  // Open where you're up to: the furthest deck that's open and not yet mastered.
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const next = [...DECKS].reverse().find((d) => !mastered(bests, d.id) && !whyLocked(d, bests));
    if (next) box.scrollLeft = Math.max(0, at(next.id).x - (box.clientWidth - NODE_W) / 2);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const peeked = peek ? deckOf(peek) : null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-[16px] text-ink-dim">🃏 Wisdom Cards · trains 🧠 Clever and ⚖️ Honesty</span>
      </div>
      <p className="text-[16px] text-ink-dim">
        Ten cards a round. Get {MASTERY} or more right to master a deck ⭐ and open the decks that grow from it. Further along the tree, decks score more. {done} of {DECKS.length} mastered.
      </p>
      <div ref={scroller} className="slot overflow-x-auto px-2 pb-3 pt-2" onClick={(e) => e.target === e.currentTarget && setPeek(null)}>
        <div className="relative mx-auto" style={{ width: TREE_W }}>
          {/* What each column's right answers are worth. */}
          <div className="relative mb-2 h-5" aria-hidden="true">
            {COLUMN_WORTH.map((w, c) => (
              <span key={c} className="absolute top-0 text-center text-[13px] text-ink-faint" style={{ left: c * COL_W, width: NODE_W }}>
                {w}× points
              </span>
            ))}
          </div>
          <div className="relative" style={{ height: TREE_H }} onClick={(e) => e.target === e.currentTarget && setPeek(null)}>
            {/* The branches. */}
            <svg className="pointer-events-none absolute inset-0" width={TREE_W} height={TREE_H} aria-hidden="true">
              {DECKS.flatMap((d) =>
                d.needs.map((n) => {
                  const lit = mastered(bests, n);
                  return (
                    <path
                      key={`${n}-${d.id}`}
                      d={BRANCH_PATHS[`${n}>${d.id}`]}
                      fill="none"
                      strokeWidth={lit ? 3 : 2}
                      opacity={lit ? 1 : 0.55}
                      style={{ stroke: lit ? "var(--color-join)" : "var(--color-ink-faint)" }}
                    />
                  );
                }),
              )}
            </svg>
            {/* The decks. */}
            <ul>
              {DECKS.map((d) => {
                const locked = whyLocked(d, bests);
                const best = bests[d.id];
                const star = mastered(bests, d.id);
                const { x, y } = at(d.id);
                return (
                  <li key={d.id} className="absolute" style={{ left: x, top: y, width: NODE_W, height: NODE_H }}>
                    <button
                      type="button"
                      title={`${d.name}: ${locked ?? d.blurb}`}
                      aria-disabled={Boolean(locked)}
                      onClick={() => (locked ? setPeek(peek === d.id ? null : d.id) : onPick(d.id))}
                      className={`tile flex h-full w-full flex-col justify-between px-1.5 py-1 text-left ${star ? "tile-join" : locked ? "tile-dark opacity-60" : "tile-locked"}`}
                    >
                      <span className="flex w-full items-center justify-between text-[15px] leading-none">
                        <span aria-hidden="true">{d.emoji}</span>
                        <span className="text-[12px] text-ink-faint">{star ? "⭐" : locked ? "🔒" : best !== undefined ? `${best}/${ROUND}` : "new"}</span>
                      </span>
                      <span className="line-clamp-2 hyphens-auto text-[12.5px] leading-[0.95] text-ink [overflow-wrap:anywhere]">{breakable(d.name)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {/* What a locked deck needs (and what it's about). */}
            {peeked && (
              <div
                className="slot absolute z-10 w-[min(15rem,calc(100vw-3rem))] space-y-1 px-3 py-2 text-[14px] shadow-lg"
                style={{ left: Math.min(at(peeked.id).x, TREE_W - 240), top: at(peeked.id).y + NODE_H + 6 }}
                role="status"
              >
                <div className="text-ink">
                  {peeked.emoji} {peeked.name}
                </div>
                <div className="text-ink-dim">{peeked.blurb}</div>
                <div className="text-ink">🔒 {whyLocked(peeked, bests)}</div>
                {peeked.needs
                  .filter((n) => !mastered(bests, n) && !whyLocked(deckOf(n), bests))
                  .map((n) => (
                    <button key={n} type="button" className="block text-join-lo underline" onClick={() => onPick(n)}>
                      Play {deckOf(n).emoji} {deckOf(n).name}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Play({
  round,
  setRound,
  bests,
  onDone,
  onAgain,
  onDecks,
  note,
  busy,
}: {
  round: Round;
  setRound: (r: Round) => void;
  bests: DeckBests;
  onDone: (deck: DeckId, right: number) => void;
  onAgain: () => void;
  onDecks: () => void;
  note: string | null;
  busy: boolean;
}) {
  const d = deckOf(round.deck);
  const top = useRef<HTMLDivElement>(null);
  // A new round (or the end of one) starts at the top of the screen.
  const finishedNow = round.at >= round.cards.length;
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, [round.cards, finishedNow]);
  const finished = finishedNow;
  const card = round.cards[Math.min(round.at, round.cards.length - 1)];
  const picked = round.picked[round.at] ?? null;
  const right = round.picked.filter((p, i) => p !== null && p === round.cards[i].answer).length;
  const wrongOnes = useMemo(() => round.cards.filter((c, i) => round.picked[i] !== null && round.picked[i] !== c.answer), [round]);

  const answer = (text: string) => {
    if (finished || picked !== null) return;
    setRound({ ...round, picked: round.picked.map((p, i) => (i === round.at ? text : p)) });
  };
  const next = () => {
    if (picked === null) return;
    const at = round.at + 1;
    setRound({ ...round, at });
    if (at >= round.cards.length) {
      // Remember what was missed (it comes back first next time) and what's been seen.
      const h = readHistory(round.deck);
      const ids = round.cards.map((c) => c.id);
      writeHistory(round.deck, { missed: wrongOnes.map((c) => c.id), seen: [...new Set([...h.seen, ...ids])] });
      onDone(round.deck, right);
    }
  };

  // Keys: 1–4 (or A–D) to answer, Enter or space for the next card.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
      const n = "1234".indexOf(e.key) >= 0 ? Number(e.key) - 1 : "abcd".indexOf(e.key.toLowerCase());
      if (picked === null && n >= 0 && n < 4 && !finished) {
        e.preventDefault();
        answer(round.options[round.at][n]);
      } else if (picked !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (finished) {
    const score = roundScore(d, right);
    const nowMastered = right >= MASTERY && !mastered(bests, d.id);
    return (
      <div ref={top} className="scroll-mt-24 space-y-3">
        <div className="slot space-y-2 px-4 py-4 text-center">
          <div className="text-[40px]" aria-hidden="true">
            {right >= MASTERY ? "⭐" : right >= ROUND / 2 ? "👍" : "📚"}
          </div>
          <div className="font-display text-[12px] text-ink">
            {right} of {ROUND} right · score {score}
          </div>
          <div className="text-ink-dim">{nowMastered ? `You've mastered ${d.name}!` : right >= MASTERY ? "Mastered again." : `${MASTERY} right masters this deck.`}</div>
          <div className="text-[16px] text-ink-dim">{busy ? "Saving…" : (note ?? "")}</div>
        </div>
        {wrongOnes.length > 0 && (
          <div className="slot space-y-2 px-3 py-2">
            <div className="label">To remember (they&apos;ll come back next time)</div>
            {wrongOnes.map((c) => (
              <div key={c.id} className="text-[16px]">
                <div className="text-ink">{c.question}</div>
                <div className="text-join-lo">→ {c.answer}</div>
                {c.why && <div className="text-[14px] text-ink-dim">{c.why}</div>}
                {c.more && <div className="text-[14px] text-ink-dim">{c.more}</div>}
                <a href={readMore(c)} target="_blank" rel="noopener noreferrer" className="text-[14px] text-join-lo underline">
                  Read more ↗
                </a>
              </div>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="join" onClick={onAgain} disabled={busy}>
            Another round of {d.name}
          </Button>
          <Button variant="dark" icon="left" onClick={onDecks}>
            Decks
          </Button>
        </div>
      </div>
    );
  }

  const correct = picked === card.answer;
  return (
    <div ref={top} className="scroll-mt-24 space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onDecks}>
          Decks
        </Button>
        <span className="text-[16px] text-ink-dim">
          {d.emoji} {d.name}
        </span>
        <span className="ml-auto text-ink">
          {right} right · card {round.at + 1} of {round.cards.length}
        </span>
      </div>
      <div className="flex gap-1" aria-hidden="true">
        {round.cards.map((c, i) => (
          <span
            key={c.id}
            className={`h-2 flex-1 border border-black ${i < round.at || (i === round.at && picked !== null) ? (round.picked[i] === c.answer ? "bg-join" : "bg-[#e0584a]") : i === round.at ? "bg-locked" : "bg-panel-2"}`}
          />
        ))}
      </div>
      <div className="flipcard mx-auto w-full max-w-[560px]">
        <div key={card.id} className={`flipcard-inner ${picked !== null ? "flipped" : ""}`}>
          {/* The front: the question and four answers (taller when the back has a picture). */}
          <div className={`flipcard-face slot space-y-3 px-4 py-4 ${card.pic ? "min-h-[460px]" : "min-h-[320px]"}`}>
            <div className="flex items-center justify-between text-[14px] text-ink-faint">
              <span>{d.name}</span>
              <span aria-hidden="true">{d.emoji}</span>
            </div>
            <p className="text-[21px] leading-snug text-ink">{card.question}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {round.options[round.at].map((text, i) => (
                <button key={text} type="button" disabled={picked !== null} onClick={() => answer(text)} className="tile tile-dark flex items-center gap-2 px-3 py-2 text-left text-[17px] text-ink">
                  <span className="font-display text-[10px] text-ink-faint">{LETTERS[i]}</span>
                  {text}
                </button>
              ))}
            </div>
          </div>
          {/* The back: right or not, the answer, and a line to learn from. */}
          <div className={`flipcard-face flipcard-back slot flex flex-col justify-between gap-3 overflow-y-auto px-4 py-4 ${correct ? "bg-join-hi" : ""}`} aria-live="polite">
            {picked !== null && (
              <>
                <div className="space-y-2">
                  <div className={`font-display text-[14px] ${correct ? "text-join-lo" : "text-[#c0392b]"}`}>{correct ? "✓ Right!" : "✗ Not quite"}</div>
                  <p className="text-[17px] text-ink-dim">{card.question}</p>
                  <p className="text-[22px] text-ink">{card.answer}</p>
                  {!correct && <p className="text-[15px] text-ink-faint">You said: {picked}</p>}
                  {card.pic && <WisdomPic id={card.pic} className="!max-w-[230px]" />}
                  {card.why && <p className="text-[17px] leading-snug text-ink-dim">{card.why}</p>}
                </div>
                <Button variant="join" icon="right" onClick={next}>
                  {round.at + 1 < round.cards.length ? "Next card" : "See how you did"}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
      {/* More about it, for anyone who wants it: a longer explanation and somewhere to read further. */}
      {picked !== null && (
        <details key={`more-${card.id}`} className="slot mx-auto w-full max-w-[560px] px-3 py-2">
          <summary className="cursor-pointer text-ink">📖 More about this</summary>
          <div className="mt-2 space-y-2 text-[16px] leading-snug text-ink-dim">
            {card.more ? <p>{card.more}</p> : card.why ? <p>{card.why}</p> : null}
            <a href={readMore(card)} target="_blank" rel="noopener noreferrer" className="inline-block text-join-lo underline">
              Read more on Wikipedia ↗
            </a>
          </div>
        </details>
      )}
      <p className="text-center text-[14px] text-ink-faint">Keys: 1–4 to answer, Enter for the next card.</p>
    </div>
  );
}

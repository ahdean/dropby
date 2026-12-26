"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useRemembered } from "@/lib/remember";
import { DECKS, MASTERY, ROUND, TOPICS, choices, dealRound, deck as deckOf, discovered, isDeckId, mastered, nextDeck, readMore, roundScore, topicOf, topicTree, whyLocked, type Card, type Deck, type DeckBests, type DeckId, type Topic, type TopicId } from "@/lib/adventure/wisdom";
import { COURSES, coursesFor, type Course } from "@/lib/adventure/wisdom-courses";
import { studyUrl } from "@/lib/adventure/study-markup";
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
/** The round being played before a refresh, if its deck and cards are still there. */
const roundBefore = (saved: unknown): Round | undefined => {
  const r = saved as Round;
  if (!isDeckId(r?.deck) || !r.cards?.length) return undefined;
  const { cards } = deckOf(r.deck);
  return r.cards.every((c) => cards.some((x) => x.id === c.id && x.question === c.question)) ? r : undefined;
};

/**
 * Wisdom Cards: pick a deck from the tree, answer ten flashcards, and turn
 * each over to learn the answer. Eight right masters a deck and opens the
 * ones that grow from it.
 */
/** Every card's fuller explanation (wisdom-more/), fetched once, when first needed. */
let moreCache: Record<string, string> | null = null;
function useMoreText(): Record<string, string> | null {
  const [more, setMore] = useState(moreCache);
  useEffect(() => {
    if (moreCache) return;
    let live = true;
    import("@/lib/adventure/wisdom-more")
      .then((m) => {
        moreCache = m.CARD_MORE;
        if (live) setMore(m.CARD_MORE);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return more;
}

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
  const [round, setRound] = useRemembered<Round | null>("cards", null, { read: roundBefore });

  const start = (id: DeckId) => {
    const random = Math.random;
    const cards = dealRound(deckOf(id), random, readHistory(id));
    setRound({ deck: id, cards, options: cards.map((c) => choices(c, random)), at: 0, picked: cards.map(() => null) });
  };

  if (!round) return <DeckTree bests={bests} onBack={onBack} onPick={start} />;
  return <Play round={round} setRound={setRound} bests={bests} onDone={onDone} onAgain={() => start(round.deck)} onNext={start} onDecks={() => setRound(null)} note={note} busy={busy} />;
}

/** Sizes on screen, in pixels: a column of the tree, a topic's tile (a little stack of its decks), a row. */
const COL_W = 118;
const NODE_W = 92;
const STACK = 3;
const ROW_H = 66;
const NODE_H = 54;
const ROMAN = ["I", "II", "III"];

type Tree = ReturnType<typeof topicTree>;
const spotOf = (tree: Tree, id: TopicId) => ({ x: tree.spots[id].col * COL_W, y: Math.round(tree.spots[id].row * ROW_H) });

/**
 * The line from a topic to one that grows from it: a curve across the gap
 * between columns, or, when it skips columns, along a gap between the
 * topics it passes (so it never seems to join them). It arrives at its own
 * height on the tile's edge, so two lines into one topic stay apart.
 */
function branchPath(tree: Tree, from: TopicId, to: TopicId, arrive: number): string {
  const a = spotOf(tree, from);
  const b = spotOf(tree, to);
  const x1 = a.x + NODE_W + 2 * STACK;
  const y1 = a.y + NODE_H / 2;
  const x2 = b.x;
  const y2 = b.y + arrive;
  const gap = COL_W - NODE_W;
  const curve = (xa: number, ya: number, xb: number, yb: number) => `C ${(xa + xb) / 2} ${ya}, ${(xa + xb) / 2} ${yb}, ${xb} ${yb}`;
  const [ca, cb] = [tree.spots[from].col, tree.spots[to].col];
  if (cb - ca < 2) return `M ${x1} ${y1} ${curve(x1, y1, x2, y2)}`;
  // A level that's clear of every topic in the columns passed, as near the end as can be.
  const tops = Object.entries(tree.spots)
    .filter(([, s]) => s.col > ca && s.col < cb)
    .map(([id]) => spotOf(tree, id as TopicId).y);
  const clear = (y: number) => tops.every((top) => y < top - 3 || y > top + NODE_H + STACK * 2 + 3);
  let lane = y2;
  for (let k = 0; k < 2000; k++) {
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

/** A topic's name, with soft hyphens where long words can break (Thermo-dynamics), for the narrow tiles. */
const breakable = (name: string) => name.replace(/\B(dynamics|statistics|graphy|ology|chemistry|ability|tecture)\b/g, "­$1");

/** How a deck stands: mastered, open to play, or locked. */
const standing = (d: Deck, bests: DeckBests) => (mastered(bests, d.id) ? "done" : whyLocked(d, bests) ? "locked" : "open");
const PIP: Record<string, string> = {
  done: "bg-join text-black border-join-lo",
  open: "bg-[var(--fill-locked)] text-black border-[var(--color-locked-lo)]",
  locked: "bg-panel-2 text-ink-faint border-[var(--outline)] opacity-70",
};

/**
 * The decks as a tree of topics growing left to right, from General
 * Knowledge at its root. Each topic is one tile, a little stack of its three
 * decks (I, II, III) folded under each other; it sits level with the topics
 * it grows from, joined to them by lines (green once the deck they need is
 * mastered). Only the topics found so far show: those open, and the next
 * locked layer. Tap a topic to play its next deck, or a numeral for that
 * deck; tap anything locked to see what opens it.
 */
function DeckTree({ bests, onBack, onPick }: { bests: DeckBests; onBack: () => void; onPick: (id: DeckId) => void }) {
  const [peek, setPeek] = useState<TopicId | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const shown = useMemo(() => TOPICS.filter((t) => discovered(t, bests)), [bests]);
  const tree = useMemo(() => topicTree(shown), [shown]);
  const width = tree.cols * COL_W - (COL_W - NODE_W);
  const height = Math.ceil((tree.rows - 1) * ROW_H + NODE_H + 2 * STACK);
  const done = DECKS.filter((d) => mastered(bests, d.id)).length;
  const hidden = TOPICS.length - shown.length;

  // Lines in: each need of each topic shown (from a topic that's shown too), spaced down the tile's edge.
  const branches = useMemo(
    () =>
      shown.flatMap((t) => {
        const from = t.needs.filter((n) => tree.spots[topicOf(n)]);
        return from.map((n, i) => ({ need: n, to: t.id, d: branchPath(tree, topicOf(n), t.id, Math.round((NODE_H * (i + 1)) / (from.length + 1))), y: (NODE_H * (i + 1)) / (from.length + 1) }));
      }),
    [shown, tree],
  );

  // Open where you're up to: the furthest topic with a deck open and not yet mastered.
  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const next = [...shown].sort((a, b) => b.tier - a.tier).find((t) => t.decks.some((d) => standing(d, bests) === "open"));
    if (next && tree.spots[next.id]) box.scrollLeft = Math.max(0, spotOf(tree, next.id).x - (box.clientWidth - NODE_W) / 2);
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tap = (t: Topic) => {
    const d = nextDeck(t, bests);
    if (d) onPick(d.id);
    else setPeek(peek === t.id ? null : t.id);
  };
  const peeked = peek ? TOPICS.find((t) => t.id === peek)! : null;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-[16px] text-ink-dim">🃏 Wisdom Cards · trains 🧠 Clever and ⚖️ Honesty</span>
      </div>
      <p className="text-[16px] text-ink-dim">
        Ten cards a round. Get {MASTERY} or more right to master a deck ⭐. Each topic has three decks, I, II and III, and mastering one opens the next (and the topics that grow from it). Further along the tree, and higher up a topic, decks score
        more.
      </p>
      <p className="text-[15px] text-ink-faint">
        {shown.length} {shown.length === 1 ? "topic" : "topics"} found · {done} {done === 1 ? "deck" : "decks"} mastered{hidden > 0 ? " · master more to find the rest of the tree" : ""}
      </p>
      <div ref={scroller} className="slot overflow-x-auto px-2 pb-3 pt-2" onClick={(e) => e.target === e.currentTarget && setPeek(null)}>
        <div className="relative mx-auto" style={{ width }}>
          {/* What each column's right answers are worth (levels I to III). */}
          <div className="relative mb-2 h-5" aria-hidden="true">
            {Array.from({ length: tree.cols }, (_, c) => (
              <span key={c} className="absolute top-0 text-center text-[13px] text-ink-faint" style={{ left: c * COL_W, width: NODE_W }}>
                {c + 1}–{c + 2}× points
              </span>
            ))}
          </div>
          <div className="relative" style={{ height }} onClick={(e) => e.target === e.currentTarget && setPeek(null)}>
            {/* The branches. */}
            <svg className="pointer-events-none absolute inset-0" width={width} height={height} aria-hidden="true">
              {branches.map((b) => {
                const lit = mastered(bests, b.need);
                const level = deckOf(b.need).level;
                const end = spotOf(tree, b.to);
                return (
                  <g key={`${b.need}>${b.to}`}>
                    <path d={b.d} fill="none" strokeWidth={lit ? 3 : 2} opacity={lit ? 1 : 0.55} style={{ stroke: lit ? "var(--color-join)" : "var(--color-ink-faint)" }} />
                    {/* Needs more than the first deck: say which. */}
                    {level > 1 && (
                      <text x={end.x - 3} y={end.y + b.y - 3} textAnchor="end" fontSize="10" style={{ fill: lit ? "var(--color-join)" : "var(--color-ink-faint)" }}>
                        {ROMAN[level - 1]}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {/* The topics. */}
            <ul>
              {shown.map((t) => {
                const { x, y } = spotOf(tree, t.id);
                const states = t.decks.map((d) => standing(d, bests));
                const tone = states.every((st) => st === "done") ? "tile-join" : states.some((st) => st !== "locked") ? "tile-locked" : "tile-dark opacity-70";
                const next = nextDeck(t, bests);
                return (
                  <li key={t.id} className="absolute" style={{ left: x, top: y, width: NODE_W + 2 * STACK, height: NODE_H + 2 * STACK }}>
                    {/* The decks folded underneath (II and III), coloured by how they stand. */}
                    {t.decks.slice(1).map((d, i) => (
                      <span
                        key={d.id}
                        aria-hidden="true"
                        className={`absolute border-2 ${states[i + 1] === "done" ? "border-join-lo bg-join" : states[i + 1] === "open" ? "border-[var(--color-locked-lo)] bg-[var(--fill-locked)]" : "border-[var(--outline)] bg-panel-3"}`}
                        style={{ left: (2 - i) * STACK, top: (2 - i) * STACK, width: NODE_W, height: NODE_H }}
                      />
                    ))}
                    <div className={`tile absolute left-0 top-0 flex flex-col ${tone}`} style={{ width: NODE_W, height: NODE_H }}>
                      <button
                        type="button"
                        title={`${t.name}: ${t.blurb}`}
                        aria-label={`${t.name}${next ? `: play ${next.name}` : ": locked"}`}
                        onClick={() => tap(t)}
                        className="flex min-h-0 flex-1 items-start gap-1 px-1.5 pt-1 text-left"
                      >
                        <span aria-hidden="true" className="text-[14px] leading-none">
                          {t.emoji}
                        </span>
                        <span className="line-clamp-2 hyphens-auto text-[12.5px] leading-[0.95] text-ink [overflow-wrap:anywhere]">{breakable(t.name)}</span>
                      </button>
                      <span className="flex gap-0.5 px-1 pb-1">
                        {t.decks.map((d, i) => (
                          <button
                            key={d.id}
                            type="button"
                            aria-label={`${d.name}: ${states[i] === "done" ? "mastered" : states[i] === "open" ? (bests[d.id] !== undefined ? `best ${bests[d.id]} of ${ROUND}` : "open") : "locked"}`}
                            title={`${d.name}: ${d.blurb}${bests[d.id] !== undefined ? ` (best ${bests[d.id]} of ${ROUND})` : ""}`}
                            onClick={() => (states[i] === "locked" ? setPeek(peek === t.id ? null : t.id) : onPick(d.id))}
                            className={`h-[17px] flex-1 border text-center font-display text-[8px] leading-[15px] ${PIP[states[i]]}`}
                          >
                            {states[i] === "done" ? "★" : ROMAN[i]}
                          </button>
                        ))}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
            {/* A topic unfolded: its three decks, and what opens each. */}
            {peeked && tree.spots[peeked.id] && (
              <div
                className="slot absolute z-10 w-[min(16rem,calc(100vw-3rem))] space-y-1.5 px-3 py-2 text-[14px] shadow-lg"
                style={{ left: Math.max(0, Math.min(spotOf(tree, peeked.id).x, width - 256)), top: spotOf(tree, peeked.id).y + NODE_H + 2 * STACK + 6 }}
                role="status"
              >
                <div className="text-ink">
                  {peeked.emoji} {peeked.name}
                </div>
                {peeked.decks.map((d) => {
                  const why = whyLocked(d, bests);
                  return (
                    <div key={d.id} className="border-t border-[var(--outline)] pt-1">
                      <div className="text-ink">
                        {ROMAN[d.level - 1]}: {d.blurb}
                      </div>
                      {why ? (
                        <div className="text-ink-faint">🔒 {why}</div>
                      ) : (
                        <div className="flex flex-wrap gap-x-3">
                          <button type="button" className="text-join-lo underline" onClick={() => onPick(d.id)}>
                            {mastered(bests, d.id) ? `⭐ Play ${d.name} again` : `Play ${d.name}`}
                          </button>
                          <a href={studyUrl(d.id)} target="_blank" rel="noopener noreferrer" className="text-join-lo underline">
                            📄 Study sheet ↗
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
                {/* What it grows from, where that can be played now. */}
                {peeked.needs
                  .filter((n) => !mastered(bests, n) && !whyLocked(deckOf(n), bests))
                  .map((n) => (
                    <button key={n} type="button" className="block text-join-lo underline" onClick={() => onPick(n)}>
                      Play {deckOf(n).emoji} {deckOf(n).name} to open it
                    </button>
                  ))}
                <CourseList courses={COURSES[peeked.id] ?? []} levels />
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
  onNext,
  onDecks,
  note,
  busy,
}: {
  round: Round;
  setRound: (r: Round) => void;
  bests: DeckBests;
  onDone: (deck: DeckId, right: number) => void;
  onAgain: () => void;
  /** Starts another deck (the next one up the topic). */
  onNext: (id: DeckId) => void;
  onDecks: () => void;
  note: string | null;
  busy: boolean;
}) {
  const d = deckOf(round.deck);
  const top = useRef<HTMLDivElement>(null);
  // The fuller explanation of each card (loaded only when a round is played).
  const extra = useMoreText();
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
    const higher = DECKS.find((x) => x.topic === d.topic && x.level === d.level + 1);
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
                {(c.more ?? extra?.[c.id]) && <div className="text-[14px] text-ink-dim">{c.more ?? extra?.[c.id]}</div>}
                <a href={readMore(c)} target="_blank" rel="noopener noreferrer" className="text-[14px] text-join-lo underline">
                  Read more ↗
                </a>
              </div>
            ))}
          </div>
        )}
        <div className="slot space-y-1 px-3 py-2 text-[16px]">
          <StudyLink deck={d} />
          <CourseList courses={coursesFor(d)} />
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Mastered: straight on to the next deck up the topic. */}
          {right >= MASTERY && higher && (
            <Button variant="join" icon="right" onClick={() => onNext(higher.id)} disabled={busy}>
              On to {higher.name}
            </Button>
          )}
          <Button variant={right >= MASTERY && higher ? "dark" : "join"} onClick={onAgain} disabled={busy}>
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
        <details key={`more-${card.id}`} open className="slot mx-auto w-full max-w-[560px] px-3 py-2">
          <summary className="cursor-pointer text-ink">📖 More about this</summary>
          <div className="mt-2 space-y-2 text-[16px] leading-snug text-ink-dim">
            {(card.more ?? extra?.[card.id]) ? <p>{card.more ?? extra?.[card.id]}</p> : card.why ? <p>{card.why}</p> : null}
            <StudyLink deck={d} />
            <a href={readMore(card)} target="_blank" rel="noopener noreferrer" className="block text-join-lo underline">
              Read more on Wikipedia ↗
            </a>
            <CourseList courses={coursesFor(d)} />
          </div>
        </details>
      )}
      <p className="text-center text-[14px] text-ink-faint">Keys: 1–4 to answer, Enter for the next card.</p>
    </div>
  );
}

/** A deck's study sheet: one page of the formulas, terms and pictures behind its questions (opens in a new tab). */
function StudyLink({ deck: d }: { deck: Deck }) {
  return (
    <a href={studyUrl(d.id)} target="_blank" rel="noopener noreferrer" className="block text-join-lo underline">
      📄 Study sheet: {d.name} ↗
    </a>
  );
}

/** Free courses to go further (open university courses and the like), each opening in a new tab; with `levels`, which decks each suits. */
function CourseList({ courses, levels = false }: { courses: Course[]; levels?: boolean }) {
  if (!courses.length) return null;
  return (
    <div className="space-y-1 border-t border-[var(--outline)] pt-1.5">
      <div className="text-ink">🎓 Free courses to go further</div>
      <ul className="space-y-1">
        {courses.map((c) => (
          <li key={c.url}>
            <a href={c.url} target="_blank" rel="noopener noreferrer" className="text-join-lo underline">
              {c.by}: {c.name} ↗
            </a>
            {levels && c.levels && <span className="text-ink-faint"> ({c.levels.map((l) => ["I", "II", "III"][l - 1]).join(", ")})</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

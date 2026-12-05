"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { DECKS, MASTERY, ROUND, choices, dealRound, deck as deckOf, mastered, readMore, roundScore, whyLocked, type Card, type DeckBests, type DeckId } from "@/lib/adventure/wisdom";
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

function DeckTree({ bests, onBack, onPick }: { bests: DeckBests; onBack: () => void; onPick: (id: DeckId) => void }) {
  const tiers = [...new Set(DECKS.map((d) => d.tier))].sort((a, b) => a - b);
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        <span className="ml-auto text-[16px] text-ink-dim">🃏 Wisdom Cards · trains 🧠 Clever and ⚖️ Honesty</span>
      </div>
      <p className="text-[16px] text-ink-dim">
        Ten cards a round. Get {MASTERY} or more right to master a deck ⭐ and open the decks that grow from it. Harder decks score more.
      </p>
      {/* The tree grows upward on wide screens; on a phone, the first deck comes first. */}
      <div className="flex flex-col gap-3 sm:flex-col-reverse">
        {tiers.map((tier) => (
          <ul key={tier} className="flex flex-wrap justify-center gap-2">
            {DECKS.filter((d) => d.tier === tier).map((d) => {
              const locked = whyLocked(d, bests);
              const best = bests[d.id];
              return (
                <li key={d.id} className="w-[min(100%,15rem)]">
                  <button
                    type="button"
                    disabled={Boolean(locked)}
                    onClick={() => onPick(d.id)}
                    className={`tile flex h-full w-full flex-col items-start gap-0.5 px-3 py-2 text-left ${mastered(bests, d.id) ? "tile-join" : locked ? "tile-dark opacity-60" : "tile-locked"}`}
                  >
                    <span className="text-ink">
                      <span aria-hidden="true">{d.emoji}</span> {d.name}
                      {mastered(bests, d.id) && " ⭐"}
                    </span>
                    <span className="text-[14px] leading-snug text-ink-dim">{locked ? `🔒 ${locked}` : d.blurb}</span>
                    <span className="text-[13px] text-ink-faint">
                      {best !== undefined ? `Best ${best} of ${ROUND}` : "Not tried yet"} · {d.worth}× points
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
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

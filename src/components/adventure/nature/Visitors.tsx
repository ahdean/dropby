"use client";

import { useEffect, useRef, useState } from "react";
import { PixelArt } from "@/components/mara/PixelArt";
import { ALPACA, ALPACA_CHEW } from "@/components/mara/sprites";
import { useFeedback } from "@/components/ui/Feedback";
import { usePersonality, useSavePersonality } from "@/lib/data/personality";
import { useSession } from "@/lib/data/session";
import { ENNEA_ANSWERS } from "@/lib/personality/questions";
import { nextAlpacaQuestion, nextOwlQuestion, noAnswers, progress, type AlpacaQuestion, type Answers } from "@/lib/personality/score";
import type { OwlQuestion } from "@/lib/personality/questions";
import { HERO_PALETTES, heroSprite } from "../hero-art";

export type VisitorKind = "owl" | "alpaca";

/** Ask for a visitor now (from a button anywhere on the page). */
export function callVisitor(kind: VisitorKind) {
  window.dispatchEvent(new CustomEvent<VisitorKind>("wheet:visitor", { detail: kind }));
}

/** The first visit comes this long after opening adventures, then no more often than every few minutes. */
const FIRST_VISIT_MS: [number, number] = [25_000, 70_000];
const BETWEEN_VISITS_MS = 6 * 60_000;
/** Each "Not now" in a row doubles the wait before the next visit (up to this many doublings). */
const MOST_DOUBLINGS = 7;
const nextKey = (userId: string) => `wheet-visitor-next:${userId}`;
const notNowKey = (userId: string) => `wheet-visitor-notnow:${userId}`;

const readNumber = (key: string) => {
  try {
    return Number(localStorage.getItem(key) ?? 0) || 0;
  } catch {
    return 0;
  }
};
const writeNumber = (key: string, value: number) => {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Not kept: they may come again sooner.
  }
};

const OWL_HELLO = ["Hoo! A question to ponder…", "Hoo-hoo. Tell me, young adventurer…", "A puzzle of right and wrong, if you please…", "Hoo! Philosophers have argued about this for centuries…"];
const OWL_THANKS = ["Hoo! Most interesting.", "Wise… or is it? Hoo!", "I shall remember that.", "Hoo-hoo. Noted, noted."];
const ALPACA_HELLO = ["Mmm-hmm! A quick question about you…", "Hello hello! Tell me something about yourself…", "*chews thoughtfully* I've been wondering…", "Hmm-mmm. Which sounds more like you?"];
const ALPACA_THANKS = ["Mmm, thank you!", "Ooh, I thought so.", "*happy humming*", "Lovely. That tells me a lot."];
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

type Visit =
  | { kind: "owl"; hello: string; q: OwlQuestion | null }
  | { kind: "alpaca"; hello: string; q: AlpacaQuestion | null };

/**
 * The owl and the alpaca: now and then (a while after you open adventures,
 * then every few minutes at most) one of them pops up in the corner with a
 * question. The owl asks philosophy questions (for the alignment chart), the
 * alpaca questions about you (for your four-letter type and Enneagram).
 * Each answer goes straight on to the next question, until you're done.
 * Saying "Not now" again and again makes them come less and less often
 * (the wait doubles each time; answering puts it back). They also come when
 * called (callVisitor).
 */
export function Visitors() {
  const { userId } = useSession();
  const { data } = usePersonality(userId);
  const save = useSavePersonality();
  const { toastError } = useFeedback();
  const [visit, setVisit] = useState<Visit | null>(null);
  const [answered, setAnswered] = useState(0);
  const answers: Answers = data?.answers ?? noAnswers();
  const shared = data?.shared ?? false;
  const latest = useRef({ answers, visiting: false });
  useEffect(() => {
    latest.current = { answers, visiting: visit !== null };
  });

  const open = (kind: VisitorKind | null) => {
    const a = latest.current.answers;
    const owl = nextOwlQuestion(a);
    const alpaca = nextAlpacaQuestion(a);
    const choice: VisitorKind | null = kind ?? (owl && alpaca ? (Math.random() < 0.5 ? "owl" : "alpaca") : owl ? "owl" : alpaca ? "alpaca" : null);
    if (choice === "owl" && owl) setVisit({ kind: "owl", hello: pick(OWL_HELLO), q: owl });
    else if (choice === "alpaca" && alpaca) setVisit({ kind: "alpaca", hello: pick(ALPACA_HELLO), q: alpaca });
    else return false;
    setAnswered(0);
    const doublings = Math.min(MOST_DOUBLINGS, readNumber(notNowKey(userId)));
    writeNumber(nextKey(userId), Date.now() + BETWEEN_VISITS_MS * 2 ** doublings);
    return true;
  };

  // Turning up now and then.
  useEffect(() => {
    let timer = 0;
    const schedule = (ms: number) => {
      timer = window.setTimeout(() => {
        const due = Date.now() >= readNumber(nextKey(userId));
        if (due && !latest.current.visiting && document.visibilityState === "visible") open(null);
        schedule(BETWEEN_VISITS_MS * (0.6 + Math.random() * 0.8));
      }, ms);
    };
    schedule(FIRST_VISIT_MS[0] + Math.random() * (FIRST_VISIT_MS[1] - FIRST_VISIT_MS[0]));
    const called = (e: Event) => open((e as CustomEvent<VisitorKind>).detail);
    window.addEventListener("wheet:visitor", called);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("wheet:visitor", called);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  // Once every question is answered: a last thank-you, then away they go.
  const finished = visit !== null && visit.q === null;
  useEffect(() => {
    if (!finished) return;
    const t = window.setTimeout(() => setVisit(null), 4000);
    return () => window.clearTimeout(t);
  }, [finished]);

  if (!visit) return null;

  /** Answer, and go straight on to the next question. */
  const answer = async (value: number) => {
    if (!visit.q) return;
    const next: Answers = { owl: { ...answers.owl }, type: { ...answers.type }, ennea: { ...answers.ennea } };
    if (visit.kind === "owl") next.owl[(visit.q as OwlQuestion).id] = value;
    else {
      const q = visit.q as AlpacaQuestion;
      if (q.kind === "type") next.type[q.q.id] = value;
      else next.ennea[q.q.id] = value;
    }
    // Answering puts the visits back to their usual pace.
    writeNumber(notNowKey(userId), 0);
    setAnswered((n) => n + 1);
    if (visit.kind === "owl") setVisit({ kind: "owl", hello: pick(OWL_THANKS), q: nextOwlQuestion(next) });
    else setVisit({ kind: "alpaca", hello: pick(ALPACA_THANKS), q: nextAlpacaQuestion(next) });
    try {
      await save.mutateAsync({ answers: next, shared });
    } catch (error) {
      toastError(error);
    }
  };

  /** "Not now" (or ✕) before answering anything: they'll wait longer before coming again. */
  const notNow = () => {
    setVisit(null);
    if (answered > 0) return;
    const doublings = Math.min(MOST_DOUBLINGS, readNumber(notNowKey(userId)) + 1);
    writeNumber(notNowKey(userId), doublings);
    writeNumber(nextKey(userId), Date.now() + BETWEEN_VISITS_MS * 2 ** doublings);
  };

  const p = progress(answers);
  const owl = visit.kind === "owl";
  const left = owl ? p.owl.of - p.owl.done : p.alpaca.of - p.alpaca.done;
  const oq = owl ? (visit.q as OwlQuestion | null) : null;
  const aq = owl ? null : (visit.q as AlpacaQuestion | null);
  const question = oq ? oq.text : aq ? (aq.kind === "type" ? aq.q.text : `“${aq.q.text}”`) : null;
  const options = oq ? oq.options.map((o) => o.text) : aq ? (aq.kind === "type" ? aq.q.options.map((o) => o.text) : ENNEA_ANSWERS.map((x) => x.text)) : [];

  return (
    <aside
      className="visitor-in fixed bottom-3 right-3 z-50 w-[min(400px,calc(100vw-24px))] border-4 border-black bg-panel shadow-[6px_6px_0_#00000055]"
      role="dialog"
      aria-label={owl ? "The owl has a question" : "The alpaca has a question"}
      onKeyDown={(e) => e.key === "Escape" && notNow()}
    >
      <div className="flex items-end gap-2 border-b-2 border-black bg-panel-2 px-2 pt-2">
        <div className="visitor-bob shrink-0">
          {owl ? (
            <PixelArt art={heroSprite("owl-sage")} palette={HERO_PALETTES["owl-sage"]} size={56} />
          ) : (
            <PixelArt art={answered % 2 ? ALPACA_CHEW : ALPACA} size={72} />
          )}
        </div>
        <div className="min-w-0 flex-1 pb-2">
          <div className="font-display text-[10px] uppercase text-ink-dim">{owl ? "The Owl" : "The Alpaca"}</div>
          <div key={visit.hello + answered} className="visitor-say text-[16px] leading-snug text-ink">
            {visit.hello}
          </div>
        </div>
        <button type="button" onClick={notNow} className="mb-2 self-start px-1 text-[18px] leading-none text-ink-dim hover:text-ink" aria-label={answered > 0 ? "Done for now" : "Not now"}>
          ✕
        </button>
      </div>
      <div className="space-y-2 p-3">
        {question ? (
          <>
            <p className="text-[17px] leading-snug text-ink">{question}</p>
            {aq?.kind === "ennea" && <p className="text-[15px] text-ink-dim">How much is that you?</p>}
            <div className="grid gap-1">
              {options.map((text, i) => (
                <button key={`${question}-${i}`} type="button" onClick={() => void answer(i)} className="tile tile-dark px-2 py-1.5 text-left text-[16px] leading-snug text-ink">
                  {text}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[14px] text-ink-faint">
              <span>
                {left} question{left === 1 ? "" : "s"} to go
              </span>
              <button type="button" onClick={notNow} className="underline hover:text-ink">
                {answered > 0 ? "I'm done for now" : "Not now"}
              </button>
            </div>
          </>
        ) : (
          <p className="text-[16px] text-ink">That&apos;s every question! Your results are under “Your nature”.</p>
        )}
      </div>
    </aside>
  );
}

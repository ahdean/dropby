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
const AFTER_NOT_NOW_MS = 20 * 60_000;
const lastKey = (userId: string) => `wheet-visitor-last:${userId}`;

const OWL_HELLO = ["Hoo! A question to ponder…", "Hoo-hoo. Tell me, young adventurer…", "A puzzle of right and wrong, if you please…", "Hoo! Philosophers have argued about this for centuries…"];
const OWL_THANKS = ["Hoo! Most interesting.", "Wise… or is it? Hoo!", "I shall remember that.", "Hoo-hoo. Noted, noted."];
const ALPACA_HELLO = ["Mmm-hmm! A quick question about you…", "Hello hello! Tell me something about yourself…", "*chews thoughtfully* I've been wondering…", "Hmm-mmm. Which sounds more like you?"];
const ALPACA_THANKS = ["Mmm, thank you!", "Ooh, I thought so.", "*happy humming*", "Lovely. That tells me a lot."];
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

type Visit =
  | { kind: "owl"; hello: string; q: OwlQuestion }
  | { kind: "alpaca"; hello: string; q: AlpacaQuestion };

/**
 * The owl and the alpaca: now and then (a while after you open adventures,
 * then every few minutes at most) one of them pops up in the corner with a
 * question. The owl asks philosophy questions (for the alignment chart), the
 * alpaca questions about you (for your four-letter type and Enneagram).
 * Answer, or "Not now". They also come when called (callVisitor).
 */
export function Visitors() {
  const { userId } = useSession();
  const { data } = usePersonality(userId);
  const save = useSavePersonality();
  const { toastError } = useFeedback();
  const [visit, setVisit] = useState<Visit | null>(null);
  const [thanks, setThanks] = useState<string | null>(null);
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
    setThanks(null);
    try {
      localStorage.setItem(lastKey(userId), String(Date.now()));
    } catch {
      // Not kept: they may come again sooner.
    }
    return true;
  };

  // Turning up now and then.
  useEffect(() => {
    let timer = 0;
    const lastVisit = () => {
      try {
        return Number(localStorage.getItem(lastKey(userId)) ?? 0);
      } catch {
        return 0;
      }
    };
    const schedule = (ms: number) => {
      timer = window.setTimeout(() => {
        const due = Date.now() - lastVisit() >= BETWEEN_VISITS_MS;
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

  // A thank-you, then away they go.
  useEffect(() => {
    if (!thanks) return;
    const t = window.setTimeout(() => setVisit(null), 6000);
    return () => window.clearTimeout(t);
  }, [thanks]);

  if (!visit) return null;

  const answer = async (value: number) => {
    const next: Answers = { owl: { ...answers.owl }, type: { ...answers.type }, ennea: { ...answers.ennea } };
    if (visit.kind === "owl") next.owl[visit.q.id] = value;
    else if (visit.q.kind === "type") next.type[visit.q.q.id] = value;
    else next.ennea[visit.q.q.id] = value;
    setThanks(pick(visit.kind === "owl" ? OWL_THANKS : ALPACA_THANKS));
    try {
      await save.mutateAsync({ answers: next, shared });
    } catch (error) {
      toastError(error);
    }
  };

  const notNow = () => {
    setVisit(null);
    try {
      // Away for longer.
      localStorage.setItem(lastKey(userId), String(Date.now() + AFTER_NOT_NOW_MS - BETWEEN_VISITS_MS));
    } catch {
      // Not kept.
    }
  };

  const p = progress(answers);
  const owl = visit.kind === "owl";
  const left = owl ? p.owl.of - p.owl.done : p.alpaca.of - p.alpaca.done;
  const more = owl ? nextOwlQuestion(answers) : nextAlpacaQuestion(answers);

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
            <PixelArt art={thanks ? ALPACA_CHEW : ALPACA} size={72} />
          )}
        </div>
        <div className="min-w-0 flex-1 pb-2">
          <div className="font-display text-[10px] uppercase text-ink-dim">{owl ? "The Owl" : "The Alpaca"}</div>
          <div className="text-[16px] leading-snug text-ink">{thanks ?? visit.hello}</div>
        </div>
        <button type="button" onClick={notNow} className="mb-2 self-start px-1 text-[18px] leading-none text-ink-dim hover:text-ink" aria-label="Not now">
          ✕
        </button>
      </div>
      <div className="space-y-2 p-3">
        {!thanks ? (
          <>
            <p className="text-[17px] leading-snug text-ink">{owl ? visit.q.text : visit.q.kind === "type" ? visit.q.q.text : `“${visit.q.q.text}”`}</p>
            {!owl && visit.q.kind === "ennea" && <p className="text-[15px] text-ink-dim">How much is that you?</p>}
            <div className="grid gap-1">
              {(owl ? visit.q.options.map((o) => o.text) : visit.q.kind === "type" ? visit.q.q.options.map((o) => o.text) : ENNEA_ANSWERS.map((x) => x.text)).map((text, i) => (
                <button key={i} type="button" onClick={() => void answer(i)} className="tile tile-dark px-2 py-1.5 text-left text-[16px] leading-snug text-ink">
                  {text}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[14px] text-ink-faint">
              <span>
                {left} question{left === 1 ? "" : "s"} to go
              </span>
              <button type="button" onClick={notNow} className="underline hover:text-ink">
                Not now
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {more && (
              <button type="button" onClick={() => open(visit.kind)} className="tile tile-join px-2 py-1 text-[16px] text-ink">
                Another question
              </button>
            )}
            <button type="button" onClick={() => setVisit(null)} className="tile tile-dark px-2 py-1 text-[16px] text-ink">
              Done
            </button>
            <span className="text-[14px] text-ink-faint">Your results are under “Your nature”.</span>
          </div>
        )}
      </div>
    </aside>
  );
}

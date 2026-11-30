"use client";

import { PixelArt } from "@/components/mara/PixelArt";
import { ALPACA } from "@/components/mara/sprites";
import { Switch } from "@/components/ui/Switch";
import { useFeedback } from "@/components/ui/Feedback";
import { usePersonality, useSavePersonality } from "@/lib/data/personality";
import { useSession } from "@/lib/data/session";
import { ENNEA_STATEMENTS, OWL_QUESTIONS, TYPE_QUESTIONS, type EnneaType } from "@/lib/personality/questions";
import { ALIGNMENT_BLURBS, AXES, ENNEA_NAMES, TYPE_BLURBS, alignment, enneagram, fourLetters, noAnswers, type Answers } from "@/lib/personality/score";
import { HERO_PALETTES, heroSprite } from "../hero-art";
import { callVisitor } from "./Visitors";

const ORDERS = ["Lawful", "Neutral", "Chaotic"] as const;
const MORALS = ["Good", "Neutral", "Evil"] as const;

/** The 3 × 3 alignment chart, with where the answers put you. */
function AlignmentChart({ answers }: { answers: Answers }) {
  const a = alignment(answers);
  const ready = a.count >= 3;
  return (
    <div className="space-y-1">
      <div className="relative grid grid-cols-[auto_repeat(3,minmax(0,1fr))] gap-0.5 text-center text-[12px] leading-tight">
        <span />
        {ORDERS.map((o) => (
          <span key={o} className="font-display text-[8px] uppercase text-ink-dim">
            {o}
          </span>
        ))}
        {MORALS.map((m) => (
          <div key={m} className="contents">
            <span className="flex items-center pr-1 font-display text-[8px] uppercase text-ink-dim">{m}</span>
            {ORDERS.map((o) => {
              const here = ready && a.order === o && a.morals === m;
              const name = o === "Neutral" && m === "Neutral" ? "True Neutral" : `${o} ${m}`;
              return (
                <span key={o} className={`flex aspect-[5/3] items-center justify-center border-2 px-0.5 ${here ? "border-black bg-locked text-black" : "border-black/30 bg-panel-2 text-ink-faint"}`}>
                  {name}
                </span>
              );
            })}
          </div>
        ))}
        {ready && (
          <span
            className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-black bg-white"
            // Inside the 3 columns (after the labels): lawful on the left, good at the top.
            style={{ left: `calc(2.6rem + (100% - 2.6rem) * ${(1 - a.law) / 2})`, top: `calc(1rem + (100% - 1rem) * ${(1 - a.good) / 2})` }}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="text-[16px] text-ink">{ready ? a.name : "Not sure yet"}</div>
      <div className="text-[15px] text-ink-dim">{ready ? ALIGNMENT_BLURBS[a.name] : "Answer a few of the owl's questions to see where you fall."}</div>
      <div className="text-[13px] text-ink-faint">
        {a.count} of {OWL_QUESTIONS.length} answered
      </div>
    </div>
  );
}

function FourLetters({ answers }: { answers: Answers }) {
  const f = fourLetters(answers);
  const blurb = TYPE_BLURBS[f.type];
  return (
    <div className="space-y-1">
      <div className="font-display text-[22px] tracking-[0.2em] text-ink">{f.type}</div>
      {blurb ? (
        <div className="text-[15px] text-ink-dim">
          <span className="text-ink">{blurb[0]}</span>: {blurb[1]}
        </div>
      ) : (
        <div className="text-[15px] text-ink-dim">The alpaca needs an answer or two on each pair of letters.</div>
      )}
      <ul className="space-y-0.5">
        {AXES.map(({ axis, letters, names }) => {
          const x = f.axes[axis];
          const pct = Math.round(x.first * 100);
          return (
            <li key={axis} className="flex items-center gap-1 text-[13px] text-ink-dim">
              <span className="w-[5.5rem] text-right">
                {names[0]} <b className="text-ink">{letters[0]}</b>
              </span>
              <span className="relative h-2.5 flex-1 overflow-hidden border border-black bg-panel-2" aria-label={x.count ? `${names[0]} ${pct}%, ${names[1]} ${100 - pct}%` : "No answers yet"}>
                {x.count > 0 && (
                  <>
                    <span className="absolute inset-y-0 left-0 bg-locked" style={{ width: `${pct}%` }} />
                    <span className="absolute inset-y-0 right-0 bg-[#4a78c2]" style={{ width: `${100 - pct}%` }} />
                  </>
                )}
              </span>
              <span className="w-[5.5rem]">
                <b className="text-ink">{letters[1]}</b> {names[1]}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="text-[13px] text-ink-faint">
        {f.count} of {TYPE_QUESTIONS.length} answered · Myers-Briggs style, for fun
      </div>
    </div>
  );
}

function Enneagram({ answers }: { answers: Answers }) {
  const e = enneagram(answers);
  const types = [1, 2, 3, 4, 5, 6, 7, 8, 9] as EnneaType[];
  return (
    <div className="space-y-1">
      {e.type ? (
        <>
          <div className="text-[16px] text-ink">
            <span className="font-display text-[18px]">
              {e.type}w{e.wing}
            </span>{" "}
            · Type {e.type}, {ENNEA_NAMES[e.type][0]} (wing {e.wing}, {ENNEA_NAMES[e.wing!][0]})
          </div>
          <div className="text-[15px] text-ink-dim">{ENNEA_NAMES[e.type][1]}</div>
        </>
      ) : (
        <div className="text-[15px] text-ink-dim">The alpaca will ask how much some sayings sound like you.</div>
      )}
      <div className="flex h-12 items-end gap-0.5" aria-hidden="true">
        {types.map((t) => (
          <div key={t} className="flex flex-1 flex-col items-center justify-end gap-0.5">
            <span className={`w-full border border-black ${t === e.type ? "bg-locked" : "bg-panel-2"}`} style={{ height: `${Math.max(2, e.scores[t] * 34)}px` }} />
            <span className="text-[11px] leading-none text-ink-dim">{t}</span>
          </div>
        ))}
      </div>
      <div className="text-[13px] text-ink-faint">
        {e.count} of {ENNEA_STATEMENTS.length} answered
      </div>
    </div>
  );
}

/**
 * Someone's nature, from the owl's and the alpaca's questions: where they sit
 * on the alignment chart, their four-letter type and their Enneagram type.
 * Your own comes with buttons to call the owl or the alpaca, to share your
 * results with your adventure friends, and to start a set of questions again.
 */
export function NatureCard({ userId, name }: { userId: string; name?: string }) {
  const { userId: me } = useSession();
  const own = userId === me;
  const { data, isLoading } = usePersonality(userId);
  const save = useSavePersonality();
  const { toastError } = useFeedback();
  if (isLoading) return null;
  if (!own && !data) {
    return (
      <section className="slot px-3 py-2 text-[15px] text-ink-dim" aria-label={`${name}'s nature`}>
        {name} hasn&apos;t shared what the owl and the alpaca found out about them.
      </section>
    );
  }
  const answers = data?.answers ?? noAnswers();
  const shared = data?.shared ?? false;
  const update = async (next: { answers?: Answers; shared?: boolean }) => {
    try {
      await save.mutateAsync({ answers: next.answers ?? answers, shared: next.shared ?? shared });
    } catch (error) {
      toastError(error);
    }
  };

  return (
    <section className="slot space-y-3 px-3 py-3" aria-label={own ? "Your nature" : `${name}'s nature`}>
      <div className="flex items-center gap-2">
        <PixelArt art={heroSprite("owl-sage")} palette={HERO_PALETTES["owl-sage"]} size={28} />
        <PixelArt art={ALPACA} size={34} />
        <div className="min-w-0">
          <div className="text-ink">{own ? "Your nature" : `${name}'s nature`}</div>
          <div className="text-[14px] text-ink-dim">{own ? "From the owl's and the alpaca's questions: the same in every adventure." : "What the owl and the alpaca found out."}</div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <div className="label">🦉 Alignment</div>
          <AlignmentChart answers={answers} />
        </div>
        <div className="space-y-4">
          <div>
            <div className="label">🦙 Type</div>
            <FourLetters answers={answers} />
          </div>
          <div>
            <div className="label">🦙 Enneagram</div>
            <Enneagram answers={answers} />
          </div>
        </div>
      </div>

      {own && (
        <div className="space-y-2 border-t-2 border-black/20 pt-2">
          <div className="flex flex-wrap gap-1">
            <button type="button" onClick={() => callVisitor("owl")} className="btn btn-sm tile tile-dark" disabled={Object.keys(answers.owl).length >= OWL_QUESTIONS.length}>
              🦉 Ask me a question
            </button>
            <button type="button" onClick={() => callVisitor("alpaca")} className="btn btn-sm tile tile-dark" disabled={Object.keys(answers.type).length + Object.keys(answers.ennea).length >= TYPE_QUESTIONS.length + ENNEA_STATEMENTS.length}>
              🦙 Ask me a question
            </button>
          </div>
          <Switch
            checked={shared}
            onChange={(on) => void update({ shared: on })}
            label="Share with the friends I'm on adventures with"
            hint={shared ? "They can see your results in their adventures with you." : "Only you can see these."}
            disabled={data?.local}
          />
          {data?.local && <p className="text-[14px] text-ink-faint">Kept on this device for now: the database file for this hasn&apos;t been run yet.</p>}
          <div className="flex flex-wrap gap-x-3 text-[14px] text-ink-faint">
            <button type="button" className="underline hover:text-ink" onClick={() => void update({ answers: { ...answers, owl: {} } })}>
              Start the owl&apos;s questions again
            </button>
            <button type="button" className="underline hover:text-ink" onClick={() => void update({ answers: { ...answers, type: {}, ennea: {} } })}>
              Start the alpaca&apos;s again
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

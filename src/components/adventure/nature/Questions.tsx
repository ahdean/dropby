"use client";

import { useState } from "react";
import { PixelArt } from "@/components/mara/PixelArt";
import { ALPACA, ALPACA_CHEW } from "@/components/mara/sprites";
import { ENNEA_ANSWERS, type OwlQuestion } from "@/lib/personality/questions";
import { nextAlpacaQuestion, nextOwlQuestion, progress, type AlpacaQuestion, type Answers } from "@/lib/personality/score";
import { HERO_PALETTES, heroSprite } from "../hero-art";

type Asker = "owl" | "alpaca";

const OWL_HELLO = ["Hoo! A question to ponder…", "Hoo-hoo. Tell me, young adventurer…", "A puzzle of right and wrong, if you please…", "Hoo! Philosophers have argued about this for centuries…"];
const OWL_THANKS = ["Hoo! Most interesting. And this one…", "Wise… or is it? Hoo! Next…", "I shall remember that. Now…", "Hoo-hoo. Noted, noted. And…"];
const ALPACA_HELLO = ["Mmm-hmm! A quick question about you…", "Hello hello! Tell me something about yourself…", "*chews thoughtfully* I've been wondering…", "Hmm-mmm. Which sounds more like you?"];
const ALPACA_THANKS = ["Mmm, thank you! And…", "Ooh, I thought so. Next…", "*happy humming* Another…", "Lovely. That tells me a lot. Now…"];

/** The same order on every redraw: a shuffle seeded by how many are answered. */
function steady(n: number) {
  let s = (n + 1) * 7919;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * The owl's and the alpaca's questions, right in "Your nature": pick who
 * asks, answer, and the next question follows. The owl asks philosophy
 * questions (for the alignment chart), the alpaca questions about you (for
 * the four-letter type and Enneagram). No pop-ups: they're only ever here.
 */
export function NatureQuestions({ answers, onAnswer }: { answers: Answers; onAnswer: (next: Answers) => void }) {
  const p = progress(answers);
  const owlLeft = p.owl.of - p.owl.done;
  const alpacaLeft = p.alpaca.of - p.alpaca.done;
  const [who, setWho] = useState<Asker>(owlLeft > 0 || alpacaLeft === 0 ? "owl" : "alpaca");
  const [answered, setAnswered] = useState(0);
  const owl = who === "owl";
  const oq: OwlQuestion | null = owl ? nextOwlQuestion(answers, steady(p.owl.done)) : null;
  const aq: AlpacaQuestion | null = owl ? null : nextAlpacaQuestion(answers, steady(p.alpaca.done));
  const question = oq ? oq.text : aq ? (aq.kind === "type" ? aq.q.text : `“${aq.q.text}”`) : null;
  const options = oq ? oq.options.map((o) => o.text) : aq ? (aq.kind === "type" ? aq.q.options.map((o) => o.text) : ENNEA_ANSWERS.map((x) => x.text)) : [];
  const left = owl ? owlLeft : alpacaLeft;
  const lines = owl ? (answered ? OWL_THANKS : OWL_HELLO) : answered ? ALPACA_THANKS : ALPACA_HELLO;
  const line = lines[(p.owl.done + p.alpaca.done) % lines.length];

  const answer = (value: number) => {
    const next: Answers = { owl: { ...answers.owl }, type: { ...answers.type }, ennea: { ...answers.ennea } };
    if (oq) next.owl[oq.id] = value;
    else if (aq?.kind === "type") next.type[aq.q.id] = value;
    else if (aq) next.ennea[aq.q.id] = value;
    else return;
    setAnswered((n) => n + 1);
    onAnswer(next);
  };

  const pick = (to: Asker) => {
    setWho(to);
    setAnswered(0);
  };

  return (
    <div className="space-y-2" aria-label="Questions">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Who's asking">
        {(
          [
            ["owl", "🦉 The owl", owlLeft],
            ["alpaca", "🦙 The alpaca", alpacaLeft],
          ] as const
        ).map(([id, label, n]) => (
          <button key={id} type="button" role="tab" aria-selected={who === id} onClick={() => pick(id)} className={`btn btn-sm tile ${who === id ? "tile-locked" : "tile-dark"}`}>
            {label} · {n ? `${n} to go` : "all done"}
          </button>
        ))}
      </div>
      <div className="border-2 border-black bg-panel-2">
        <div className="flex items-end gap-2 border-b-2 border-black/30 px-2 pt-2">
          <div className="visitor-bob shrink-0">
            {owl ? <PixelArt art={heroSprite("owl-sage")} palette={HERO_PALETTES["owl-sage"]} size={44} /> : <PixelArt art={answered % 2 ? ALPACA_CHEW : ALPACA} size={56} />}
          </div>
          <div key={`${who}-${p.owl.done}-${p.alpaca.done}`} className="visitor-say min-w-0 flex-1 pb-2 text-[16px] leading-snug text-ink">
            {question ? line : owl ? "Hoo! You've answered every one of my questions." : "Mmm! That's every question I had. Thank you!"}
          </div>
        </div>
        {question && (
          <div className="space-y-2 p-2">
            <p className="text-[17px] leading-snug text-ink">{question}</p>
            {aq?.kind === "ennea" && <p className="text-[15px] text-ink-dim">How much is that you?</p>}
            <div className="grid gap-1">
              {options.map((text, i) => (
                <button key={`${question}-${i}`} type="button" onClick={() => answer(i)} className="tile tile-dark px-2 py-1.5 text-left text-[16px] leading-snug text-ink">
                  {text}
                </button>
              ))}
            </div>
            <p className="text-[14px] text-ink-faint">
              {left} question{left === 1 ? "" : "s"} to go · come back any time
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

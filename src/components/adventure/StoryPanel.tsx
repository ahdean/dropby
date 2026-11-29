"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { describeChange } from "@/lib/adventure/attributes";
import { together } from "@/lib/adventure/bond";
import type { AdventureState } from "@/lib/adventure/state";
import { choiceOpen, scene } from "@/lib/adventure/story";

/**
 * The story: the scene you're both on, its dilemma, and your answer. Once
 * you've both answered, what happened (it depends on both answers) shows
 * above the next scene.
 */
export function StoryPanel({
  state,
  me,
  partner,
  partnerName,
  onAnswer,
  busy,
}: {
  state: AdventureState;
  me: string;
  partner: string;
  partnerName: string;
  onAnswer: (sceneId: string, choice: string) => void;
  busy: boolean;
}) {
  const [showHistory, setShowHistory] = useState(false);
  const current = scene(state.story.scene);
  const mine = state.story.answers[me];
  const theirs = state.story.answers[partner];
  const last = state.story.history[state.story.history.length - 1];
  const both = together(state.players[me].attributes, state.players[partner].attributes);
  const ready = Boolean(state.players[me].hero && state.players[partner].hero);

  return (
    <div className="space-y-4">
      {last && (
        <div className="slot border-l-4 !border-l-locked px-3 py-2">
          <div className="font-display text-[8px] uppercase text-ink-faint">What happened · {scene(last.scene)?.title}</div>
          <p className="text-ink">{last.outcome}</p>
        </div>
      )}

      {!current ? (
        <div className="slot px-3 py-4 text-center">
          <p className="font-display text-[11px] text-ink">The end of Chapter 1, for now</p>
          <p className="mt-1 text-ink-dim">The first lantern burns again. More of the story is on its way.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div>
            <div className="font-display text-[8px] uppercase text-ink-faint">{current.chapter}</div>
            <h3 className="font-display text-[13px] leading-snug text-ink">{current.title}</h3>
            <p className="mt-1 text-ink">{current.text}</p>
          </div>
          {!ready ? (
            <p className="text-locked">The story starts once you&apos;ve both chosen a hero.</p>
          ) : mine ? (
            <div className="space-y-1">
              <p className="text-ink-dim">
                You chose: <span className="text-ink">{current.choices.find((c) => c.id === mine)?.label}</span>
              </p>
              <p className="text-locked">
                {theirs ? "Working out what happens…" : `Waiting for ${partnerName} to choose. What happens depends on both your answers.`}
              </p>
            </div>
          ) : (
            <>
              {theirs && <p className="text-[16px] text-locked">{partnerName} has answered. Your choice decides what happens.</p>}
              <ul className="space-y-2">
                {current.choices.map((c) => {
                  const open = choiceOpen(c, both);
                  return (
                    <li key={c.id}>
                      <Button
                        variant={open ? "dark" : "stone"}
                        className="w-full !justify-start text-left"
                        disabled={!open || busy}
                        onClick={() => onAnswer(current.id, c.id)}
                        title={c.effects ? describeChange(c.effects) : undefined}
                      >
                        <span className="min-w-0 flex-1">
                          {c.label}
                          {!open && c.together && (
                            <span className="block text-[14px] text-ink-faint">
                              Needs {c.together.min} {c.together.attribute === "hardWorking" ? "hard work" : c.together.attribute} between you (you have{" "}
                              {both[c.together.attribute]})
                            </span>
                          )}
                        </span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
              <p className="text-[16px] text-ink-faint">Your answer changes your hero; what happens next depends on both answers.</p>
            </>
          )}
        </div>
      )}

      {state.story.history.length > 1 && (
        <div>
          <button type="button" className="btn-ghost" onClick={() => setShowHistory((s) => !s)} aria-expanded={showHistory}>
            {showHistory ? "Hide the story so far" : "The story so far"}
          </button>
          {showHistory && (
            <ol className="mt-2 space-y-2">
              {state.story.history.map((h, i) => (
                <li key={i} className="text-[17px]">
                  <span className="text-ink">{scene(h.scene)?.title}: </span>
                  <span className="text-ink-dim">{h.outcome}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

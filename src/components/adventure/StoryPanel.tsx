"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { describeChange } from "@/lib/adventure/attributes";
import { together } from "@/lib/adventure/bond";
import { hero } from "@/lib/adventure/heroes";
import { roleOf, storyStatus, type AdventureState } from "@/lib/adventure/state";
import { ROADS, choiceOpen, choicesFor, fillIn, scene, sceneText } from "@/lib/adventure/story";
import { StoryArt } from "./StoryArt";

/**
 * The story: the scene you're on and its choice. Scenes of your own part you
 * play whenever you like; at a scene for both of you, the story waits until
 * you've both answered, and what happens depends on both answers. What
 * happened last shows above the next scene.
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
  const role = roleOf(state, me);
  const { scene: current, answered } = storyStatus(state, me);
  const myHero = hero(state.players[me].hero);
  const theirHero = hero(state.players[partner].hero);
  const fill = (text: string) =>
    fillIn(text, { animal: myHero?.animal.toLowerCase() ?? "kid", friend: partnerName, friendAnimal: theirHero?.animal.toLowerCase() ?? "kid" });
  const played = state.story.history.filter((h) => h.players.includes(me) && h.outcome);
  const last = played[played.length - 1];
  const both = together(state.players[me].attributes, state.players[partner].attributes);
  const partnerScene = scene(state.story.at[partner]);
  const myAnswer = current ? state.story.waiting[current.id]?.[me] : undefined;
  const theirAnswer = current ? state.story.waiting[current.id]?.[partner] : undefined;
  const road = state.players[me].road;
  const forBoth = current?.who === "both";
  // The panels show the two heroes by part: whoever started the adventure is left on the island.
  const firstId = state.story.first;
  const secondId = firstId === me ? partner : me;

  return (
    <div className="space-y-4">
      {last && (
        <div className="slot border-l-4 !border-l-locked px-3 py-2">
          <div className="font-display text-[8px] uppercase text-ink-faint">What happened · {scene(last.scene)?.title}</div>
          <p className="text-ink">{fill(last.outcome)}</p>
        </div>
      )}

      {!current ? (
        <div className="slot px-3 py-4 text-center">
          <p className="font-display text-[11px] text-ink">The end of the story so far</p>
          <p className="mt-1 text-ink-dim">More of the story is on its way.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <StoryArt scene={current.id} first={state.players[firstId]?.hero ?? null} second={state.players[secondId]?.hero ?? null} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[8px] uppercase text-ink-faint">{current.chapter}</span>
              <span className={`border-2 border-current px-1 text-[13px] leading-tight ${forBoth ? "text-locked" : "text-ink-dim"}`}>{forBoth ? "👥 Together" : "🧍 Your part"}</span>
            </div>
            <h3 className="font-display text-[13px] leading-snug text-ink">{current.title}</h3>
            <p className="mt-1 text-ink">{fill(sceneText(current, role))}</p>
          </div>
          {!myHero ? (
            <p className="text-locked">Choose your hero to start the story.</p>
          ) : answered ? (
            <div className="space-y-1">
              <p className="text-ink-dim">
                You chose: <span className="text-ink">{choicesFor(current, role).find((c) => c.id === myAnswer)?.label}</span>
              </p>
              <p className="text-locked">
                {partnerScene?.id === current.id
                  ? `Waiting for ${partnerName} to choose. What happens depends on both your answers.`
                  : theirHero && partnerScene
                    ? `Waiting for ${partnerName} to get here (they're at "${partnerScene.title}"). What happens depends on both your answers.`
                    : `Waiting for ${partnerName} to choose a hero and catch up.`}
              </p>
            </div>
          ) : (
            <>
              {forBoth && theirAnswer && <p className="text-[16px] text-locked">{partnerName} has answered. Your choice decides what happens.</p>}
              <ul className="space-y-2">
                {choicesFor(current, role).map((c) => {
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
                          {c.road && (
                            <span className="block text-[14px] text-ink-faint">
                              {ROADS[c.road].emoji} Sets you on {ROADS[c.road].name} · {describeChange(c.effects)}
                            </span>
                          )}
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
              <p className="text-[16px] text-ink-faint">
                {forBoth
                  ? `This part is for you and ${partnerName}: your answer changes your hero, and what happens next depends on both answers.`
                  : "Your own part of the story: play it whenever you like. Your answer changes your hero."}
              </p>
            </>
          )}
        </div>
      )}

      {(road || (partnerScene && partnerScene.id !== current?.id && theirHero)) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[16px] text-ink-dim">
          {road && (
            <span title={ROADS[road].blurb}>
              {ROADS[road].emoji} You&apos;re on {ROADS[road].name}
            </span>
          )}
          {partnerScene && partnerScene.id !== current?.id && theirHero && (
            <span>
              {partnerName} is at &ldquo;{partnerScene.title}&rdquo;
            </span>
          )}
        </div>
      )}

      {played.length > 1 && (
        <div>
          <button type="button" className="btn-ghost" onClick={() => setShowHistory((s) => !s)} aria-expanded={showHistory}>
            {showHistory ? "Hide the story so far" : "The story so far"}
          </button>
          {showHistory && (
            <ol className="mt-2 space-y-2">
              {played.map((h, i) => (
                <li key={i} className="text-[17px]">
                  <span className="text-ink">{scene(h.scene)?.title}: </span>
                  <span className="text-ink-dim">{fill(h.outcome)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { StoryArt } from "./StoryArt";
import { Button, IconButton } from "@/components/ui/Button";
import { describeChange } from "@/lib/adventure/attributes";
import { together } from "@/lib/adventure/bond";
import { hero, type HeroId } from "@/lib/adventure/heroes";
import { roleOf, storyPages, storyStatus, type AdventureState, type StoryPage } from "@/lib/adventure/state";
import { ROADS, choiceOpen, choicesFor, fillIn, scene, sceneText, type Role, type StoryScene } from "@/lib/adventure/story";

/**
 * The story, as pages to turn (‹ › or the arrow keys): both players read the
 * whole story in order, their friend's part included, and answer in their own
 * part and the scenes for both. After an answer the page stays to show what
 * came of it, with Next to carry on. It opens on the first of the friend's
 * scenes not read yet (or the reader's own scene), and remembers the page.
 */
export function StoryPanel({
  adventureId,
  state,
  me,
  partner,
  partnerName,
  onAnswer,
  busy,
}: {
  adventureId: string;
  state: AdventureState;
  me: string;
  partner: string;
  partnerName: string;
  onAnswer: (sceneId: string, choice: string) => void;
  busy: boolean;
}) {
  const role = roleOf(state, me);
  const at = state.story.at[me] ?? null;
  const pages = storyPages(state, me);
  const last = pages.length - 1;
  const storageKey = `wheet-story-page:${adventureId}:${me}`;

  /** Where to open: the friend's first scene after the reader's own latest one, or the reader's own scene. */
  const opening = () => {
    let ownLatest = -1;
    pages.forEach((p, i) => {
      if (p.kind === "played" && p.by !== "friend") ownLatest = i;
    });
    const unread = pages.findIndex((p, i) => i > ownLatest && p.kind === "played" && p.by === "friend");
    return pages[unread >= 0 ? unread : last].key;
  };
  const [selected, setSelected] = useState<string>(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null") as { at: string | null; key: string } | null;
      if (saved && saved.at === at && pages.some((p) => p.key === saved.key)) return saved.key;
    } catch {
      // No saved page: open as usual.
    }
    return opening();
  });
  const found = pages.findIndex((p) => p.key === selected);
  const index = found >= 0 ? found : last;
  const page = pages[index];

  const go = (i: number) => {
    const target = pages[Math.max(0, Math.min(last, i))];
    setSelected(target.key);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ at, key: target.key }));
    } catch {
      // Not remembered: fine.
    }
  };

  // The arrow keys turn the pages (unless typing).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (event.key === "ArrowLeft" && index > 0) go(index - 1);
      else if (event.key === "ArrowRight" && index < last) go(index + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const myHero = hero(state.players[me].hero);
  const theirHero = hero(state.players[partner].hero);
  const fill = (text: string) =>
    fillIn(text, { animal: myHero?.animal.toLowerCase() ?? "kid", friend: partnerName, friendAnimal: theirHero?.animal.toLowerCase() ?? "kid" });
  // The panels show the heroes by part: whoever started the adventure is left on the island.
  const firstId = state.story.first;
  const secondId = firstId === me ? partner : me;
  const cast = { first: state.players[firstId]?.hero ?? null, second: state.players[secondId]?.hero ?? null };


  return (
    <div className="space-y-4">
      <nav className="flex items-center gap-2" aria-label="Story pages">
        <IconButton icon="left" label="Previous page" disabled={index === 0} onClick={() => go(index - 1)} />
        <span className="min-w-0 flex-1 text-center text-[16px] text-ink-dim">
          Page {index + 1} of {pages.length}
          {index < last && (
            <>
              {" · "}
              <button type="button" className="link" onClick={() => go(last)}>
                Latest
              </button>
            </>
          )}
        </span>
        <IconButton icon="right" label="Next page" disabled={index >= last} onClick={() => go(index + 1)} />
      </nav>

      {page.kind === "pending" ? (
        <div className="slot space-y-1 px-3 py-4 text-center">
          <p className="font-display text-[11px] text-ink">Meanwhile…</p>
          <p className="text-ink-dim">
            {partnerName}&apos;s part of the story comes here: {page.count} {page.count === 1 ? "scene" : "scenes"} they haven&apos;t played yet. They&apos;ll
            appear on this page as soon as {partnerName} plays them.
          </p>
        </div>
      ) : page.kind === "end" ? (
        <div className="slot px-3 py-4 text-center">
          <p className="font-display text-[11px] text-ink">The end of the story so far</p>
          <p className="mt-1 text-ink-dim">More of the story is on its way.</p>
        </div>
      ) : (
        <ScenePage
          page={page}
          state={state}
          me={me}
          partner={partner}
          partnerName={partnerName}
          role={role}
          fill={fill}
          cast={cast}
          busy={busy}
          onAnswer={onAnswer}
        />
      )}

      {index < last && (
        <div className="flex justify-end">
          <Button variant="join" onClick={() => go(index + 1)}>
            Next ›
          </Button>
        </div>
      )}
      {index === last && <Whereabouts state={state} me={me} partner={partner} partnerName={partnerName} />}
    </div>
  );
}

/** What came of a scene's answers, for this reader. Null when there's nothing to tell. */
function resultFor(s: StoryScene, answers: Record<string, string>, me: string, partner: string, mine: boolean): string | null {
  if (s.who === "both") return null;
  const player = mine ? me : partner;
  const choice = s.choices.find((c) => c.id === answers[player]);
  if (!choice) return null;
  return mine ? (choice.result ?? null) : (choice.told ?? choice.result ?? null);
}

function ScenePage({
  page,
  state,
  me,
  partner,
  partnerName,
  role,
  fill,
  cast,
  busy,
  onAnswer,
}: {
  page: Extract<StoryPage, { kind: "played" | "current" }>;
  state: AdventureState;
  me: string;
  partner: string;
  partnerName: string;
  role: Role;
  fill: (text: string) => string;
  cast: { first: HeroId | null; second: HeroId | null };
  busy: boolean;
  onAnswer: (sceneId: string, choice: string) => void;
}) {
  const s = page.scene;
  const forBoth = s.who === "both";
  const mine = s.who === role;
  const otherRole: Role = role === "first" ? "second" : "first";
  const text = forBoth || mine ? sceneText(s, role) : (s.told ?? s.text);
  const tag = forBoth ? "👥 Together" : mine ? "🧍 Your part" : `👤 ${partnerName}'s part`;

  return (
    <div className="space-y-3">
      <StoryArt scene={s.id} first={cast.first} second={cast.second} />
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[8px] uppercase text-ink-faint">{s.chapter}</span>
          <span className={`border-2 border-current px-1 text-[13px] leading-tight ${forBoth ? "text-locked" : "text-ink-dim"}`}>{tag}</span>
        </div>
        <h3 className="font-display text-[13px] leading-snug text-ink">{s.title}</h3>
        <p className="mt-1 text-ink">{fill(text)}</p>
      </div>

      {page.kind === "played" ? (
        <PlayedResult s={s} entry={page.entry} me={me} partner={partner} partnerName={partnerName} role={role} otherRole={otherRole} fill={fill} />
      ) : (
        <CurrentChoices s={s} state={state} me={me} partner={partner} partnerName={partnerName} role={role} busy={busy} onAnswer={onAnswer} />
      )}
    </div>
  );
}

function PlayedResult({
  s,
  entry,
  me,
  partner,
  partnerName,
  role,
  otherRole,
  fill,
}: {
  s: StoryScene;
  entry: Extract<StoryPage, { kind: "played" }>["entry"];
  me: string;
  partner: string;
  partnerName: string;
  role: Role;
  otherRole: Role;
  fill: (text: string) => string;
}) {
  const label = (r: Role, player: string) => choicesFor(s, r).find((c) => c.id === entry.answers[player])?.label;
  const mine = s.who === role;
  let who: string;
  let result: string;
  if (s.who === "both") {
    who = `You: ${label(role, me) ?? "?"} · ${partnerName}: ${label(otherRole, partner) ?? "?"}`;
    result = entry.outcome;
  } else if (mine) {
    who = `You chose: ${label(role, me) ?? "?"}`;
    result = resultFor(s, entry.answers, me, partner, true) ?? entry.outcome;
  } else {
    who = `${partnerName} chose: ${label(otherRole, partner) ?? "?"}`;
    result = resultFor(s, entry.answers, me, partner, false) ?? "";
  }
  return (
    <div className="slot border-l-4 !border-l-locked px-3 py-2">
      <div className="text-[16px] text-ink-dim">{who}</div>
      {result && <p className="text-ink">{fill(result)}</p>}
    </div>
  );
}

function CurrentChoices({
  s,
  state,
  me,
  partner,
  partnerName,
  role,
  busy,
  onAnswer,
}: {
  s: StoryScene;
  state: AdventureState;
  me: string;
  partner: string;
  partnerName: string;
  role: Role;
  busy: boolean;
  onAnswer: (sceneId: string, choice: string) => void;
}) {
  const { answered } = storyStatus(state, me);
  const forBoth = s.who === "both";
  const both = together(state.players[me].attributes, state.players[partner].attributes);
  const partnerScene = scene(state.story.at[partner]);
  const myAnswer = state.story.waiting[s.id]?.[me];
  const theirAnswer = state.story.waiting[s.id]?.[partner];
  const theirHero = hero(state.players[partner].hero);

  if (!state.players[me].hero) return <p className="text-locked">Choose your hero to start the story.</p>;
  if (answered) {
    return (
      <div className="space-y-1">
        <p className="text-ink-dim">
          You chose: <span className="text-ink">{choicesFor(s, role).find((c) => c.id === myAnswer)?.label}</span>
        </p>
        <p className="text-locked">
          {partnerScene?.id === s.id
            ? `Waiting for ${partnerName} to choose. What happens depends on both your answers.`
            : theirHero && partnerScene
              ? `Waiting for ${partnerName} to get here (they're at "${partnerScene.title}"). What happens depends on both your answers.`
              : `Waiting for ${partnerName} to choose a hero and catch up.`}
        </p>
      </div>
    );
  }
  return (
    <>
      {forBoth && theirAnswer && <p className="text-[16px] text-locked">{partnerName} has answered. Your choice decides what happens.</p>}
      <ul className="space-y-2">
        {choicesFor(s, role).map((c) => {
          const open = choiceOpen(c, both);
          return (
            <li key={c.id}>
              <Button
                variant={open ? "dark" : "stone"}
                className="w-full !justify-start text-left"
                disabled={!open || busy}
                onClick={() => onAnswer(s.id, c.id)}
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
  );
}

/** Under the latest page: the reader's road, and where their friend is in the story. */
function Whereabouts({ state, me, partner, partnerName }: { state: AdventureState; me: string; partner: string; partnerName: string }) {
  const road = state.players[me].road;
  const partnerScene = scene(state.story.at[partner]);
  const mineScene = state.story.at[me];
  const showPartner = partnerScene && partnerScene.id !== mineScene && state.players[partner].hero;
  if (!road && !showPartner) return null;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[16px] text-ink-dim">
      {road && (
        <span title={ROADS[road].blurb}>
          {ROADS[road].emoji} You&apos;re on {ROADS[road].name}
        </span>
      )}
      {showPartner && (
        <span>
          {partnerName} is at &ldquo;{partnerScene.title}&rdquo;
        </span>
      )}
    </div>
  );
}

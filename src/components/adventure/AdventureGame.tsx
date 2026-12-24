"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArenaGame } from "./ArenaGame";
import { PrestigeBadge } from "./HeroSheet";
import { prestige } from "@/lib/adventure/progression";
import { HeroPicker } from "./HeroPicker";
import { HeroPortrait } from "./HeroPortrait";
import { HeroSheet } from "./HeroSheet";
import { armed } from "@/lib/adventure/skills";
import { StoryPanel } from "./StoryPanel";
import { Training } from "./Training";
import { Village } from "./Village";
import { Health } from "./Health";
import { NatureCard } from "./nature/NatureCard";
import { Inbox } from "@/components/messages/MessagesScreen";
import { useMessaging } from "@/components/messages/Messaging";
import { useConversations } from "@/lib/data/messages";
import { Button } from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { bondOf } from "@/lib/adventure/bond";
import { hero } from "@/lib/adventure/heroes";
import type { Action } from "@/lib/adventure/state";
import { RuleError, storyStatus } from "@/lib/adventure/state";
import { partnerOf, stateOf, useAdventureActions, useAdventureLog, type AdventureRow } from "@/lib/data/adventures";
import { useMe, useProfiles } from "@/lib/data/profiles";
import { useSession } from "@/lib/data/session";
import { timeAgo } from "@/lib/time";
import { dollars } from "@/lib/adventure/money";

type Tab = "story" | "arena" | "training" | "village" | "health" | "heroes";

const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: "story", label: "Story", emoji: "📜" },
  { id: "arena", label: "Arena", emoji: "🏟️" },
  { id: "training", label: "Training", emoji: "🎯" },
  { id: "village", label: "Village", emoji: "🏡" },
  { id: "health", label: "Health", emoji: "🩺" },
  { id: "heroes", label: "People", emoji: "🧑" },
];

/** One adventure: the two people at the top, then the story, arena, training, village, health and people. */
export function AdventureGame({ row }: { row: AdventureRow }) {
  const { userId } = useSession();
  const { me } = useMe();
  const { byId: profiles } = useProfiles();
  const { toast, toastError } = useFeedback();
  const partnerFirstName = profiles.get(partnerOf(row, userId))?.name?.split(" ")[0] ?? "";
  const actions = useAdventureActions(me?.name?.split(" ")[0] ?? "", partnerFirstName);
  const log = useAdventureLog(row.id);
  const [tab, setTab] = useState<Tab>("story");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [showAllLog, setShowAllLog] = useState(false);

  const partnerId = partnerOf(row, userId);
  const partnerName = profiles.get(partnerId)?.name?.split(" ")[0] ?? "Your friend";
  const state = stateOf(row);
  const mine = state.players[userId];
  const theirs = state.players[partnerId];
  const myHero = hero(mine.hero);
  const theirHero = hero(theirs.hero);
  const bond = myHero && theirHero ? bondOf(myHero, theirHero) : null;

  /** Make a move; the line for the log comes back (or null if it wasn't allowed). */
  const act = async (action: Action): Promise<string | null> => {
    setBusy(true);
    try {
      return await actions.act(row, action);
    } catch (error) {
      toastError(error instanceof RuleError ? error.message : error, "Couldn't do that.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  // An invitation not yet accepted.
  if (row.status === "invited") {
    const invitedMe = row.partner_id === userId;
    return (
      <Frame>
        <div className="panel space-y-3 p-4 text-center">
          <AdventurePicture />
          <p className="text-ink">
            {invitedMe ? `${partnerName} wants to start an adventure with you.` : `Waiting for ${partnerName} to say yes to your adventure.`}
          </p>
          {!invitedMe && (
            <p className="text-[16px] text-ink-faint">
              Adventures normally start straight away. This one waits because the database is missing the file
              supabase/migrations/20261201000100_adventures_start_right_away.sql: once it&apos;s run in Supabase (see README), adventures start
              at once, this one included.
            </p>
          )}
          <div className="flex justify-center gap-2">
            {invitedMe && (
              <Button
                variant="join"
                icon="check"
                busy={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await actions.accept(row);
                    toast("The adventure begins!", "success");
                  } catch (error) {
                    toastError(error);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Start the adventure
              </Button>
            )}
            <Button
              variant="dark"
              onClick={async () => {
                try {
                  await actions.remove(row.id);
                } catch (error) {
                  toastError(error);
                }
              }}
            >
              {invitedMe ? "No thanks" : "Cancel the invitation"}
            </Button>
          </div>
        </div>
      </Frame>
    );
  }

  // Your hero first.
  if (!myHero) {
    return (
      <Frame>
        <section className="panel p-4">
          <h2 className="mb-3 font-display text-[12px] text-ink">Who will you be?</h2>
          <HeroPicker
            partnerHero={theirs.hero}
            busy={busy}
            onChoose={async (id) => {
              const line = await act({ type: "choose-hero", hero: id });
              if (line) toast(`You're ${hero(id)?.name}!`, "success");
            }}
          />
        </section>
      </Frame>
    );
  }

  const storyWaitsOnMe = storyStatus(state, userId).yourTurn;

  return (
    <Frame>
      {/* the two heroes, side by side */}
      <section className="panel flex flex-wrap items-center gap-3 p-3">
        <HeroChip name="You" playerHero={mine.hero} level={mine.level} />
        <span className="font-display text-[10px] text-ink-faint" aria-hidden="true">
          &amp;
        </span>
        <HeroChip name={partnerName} playerHero={theirs.hero} level={theirs.level} />
        <div className="ml-auto text-right">
          {bond ? (
            <div className="font-display text-[10px] text-locked" title={bond.blurb}>
              {bond.name}
            </div>
          ) : (
            <div className="text-[16px] text-ink-faint">Waiting for {partnerName} to choose who to be</div>
          )}
          <div className="text-ink-dim">💵 {dollars(state.coins)}</div>
        </div>
        {/* a private chat with your adventure friend, a tap away */}
        <PartnerChat partnerId={partnerId} name={partnerName} />
      </section>

      <nav className="flex flex-wrap gap-1" role="tablist" aria-label="Adventure">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => {
              setTab(t.id);
              setNote(null);
            }}
            className={`btn btn-sm tile relative ${tab === t.id ? "tile-locked" : "tile-dark"}`}
          >
            <span aria-hidden="true">{t.emoji}</span>
            {t.label}
            {t.id === "story" && storyWaitsOnMe && <span className="badge absolute -right-2 -top-2">!</span>}
            {t.id === "heroes" && mine.skillPoints > 0 && <span className="badge absolute -right-2 -top-2">{mine.skillPoints}</span>}
          </button>
        ))}
      </nav>

      <section className="panel p-4" role="tabpanel">
        {tab === "story" && (
          <StoryPanel
            adventureId={row.id}
            state={state}
            me={userId}
            partner={partnerId}
            partnerName={partnerName}
            busy={busy}
            onAnswer={(sceneId, choice) => void act({ type: "story-answer", scene: sceneId, choice })}
          />
        )}
        {tab === "arena" && (
          <ArenaGame
            you={{ name: "You", heroId: myHero.id, attributes: mine.attributes, skills: armed(mine.skills, mine.loadout) }}
            partner={theirHero ? { name: partnerName, heroId: theirHero.id, attributes: theirs.attributes, skills: armed(theirs.skills, theirs.loadout) } : null}
            level={mine.level}
            opened={Math.max(mine.arenas ?? 0, mine.jungle ? 1 : 0)}
            borrow={bond && theirHero ? { you: bond.borrow(myHero, theirHero), partner: bond.borrow(theirHero, myHero) } : {}}
            busy={busy}
            note={note}
            onFinish={async (result) => {
              setNote(null);
              const line = await act({
                type: "arena",
                captures: result.captures,
                place: result.place,
                stunnedPartner: result.stunnedPartner,
                helpedPartner: result.helpedPartner,
                arena: result.kind,
              });
              setNote(line);
            }}
          />
        )}
        {tab === "training" && <Training player={mine} busy={busy} onResult={(game, score, extra) => act({ type: "training", game, score, ...extra })} />}
        {tab === "village" && <Village state={state} me={userId} busy={busy} onAct={act} />}
        {tab === "health" && <Health storageKey={`${row.id}:${userId}`} />}
        {tab === "heroes" && (
          <div className="space-y-6">
            {/* the two of you, as people: who you are in the lake town */}
            <div className="grid gap-3 sm:grid-cols-2">
              <PersonCard who="You" id={mine.hero} level={mine.level} />
              <PersonCard who={partnerName} id={theirs.hero} level={theirs.level} />
            </div>
            {/* what you've practised (it counts in the arena), folded away */}
            <details className="slot px-3 py-2" open={mine.skillPoints > 0 ? true : undefined}>
              <summary className="cursor-pointer font-display text-[10px] text-ink">
                Training &amp; skills{mine.skillPoints > 0 ? ` · ${mine.skillPoints} point${mine.skillPoints === 1 ? "" : "s"} to spend` : ""}
              </summary>
              <div className="mt-3 space-y-6">
                <HeroSheet
                  player={mine}
                  owner="Your"
                  mine
                  busy={busy}
                  onLearn={(id) => void act({ type: "learn-skill", skill: id })}
                  onStartOver={(branch) => void act({ type: "start-branch-over", branch })}
                  onLoadout={(skills) => void act({ type: "loadout", skills })}
                />
                <div className="border-t-2 border-black pt-4">
                  <HeroSheet player={theirs} owner={partnerName} mine={false} busy onLearn={() => {}} />
                </div>
              </div>
            </details>
            <div className="space-y-3 border-t-2 border-black pt-4">
              <NatureCard userId={userId} />
              <NatureCard userId={partnerId} name={partnerName} />
            </div>
          </div>
        )}
      </section>

      {/* what's happened lately */}
      {log.length > 0 && (
        <section className="panel p-4" aria-label="What's happened">
          <div className="label">What&apos;s happened</div>
          <ul className="space-y-1.5">
            {log.slice(0, showAllLog ? log.length : 12).map((line) => (
              <li key={line.id} className="flex items-start gap-2 text-[17px]">
                <HeroPortrait id={state.players[line.user_id]?.hero ?? null} size={22} className="mt-0.5 shrink-0" />
                <span className="min-w-0">
                  <span className="text-ink">{line.summary}</span>{" "}
                  <span className="text-ink-faint">
                    · {line.user_id === userId ? "you" : partnerName} · {timeAgo(line.created_at)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          {log.length > 12 && (
            <button type="button" className="btn-ghost mt-2" onClick={() => setShowAllLog((v) => !v)}>
              {showAllLog ? "Show less" : `Show all ${log.length}`}
            </button>
          )}
        </section>
      )}

      {/* private messages (they used to be in the top bar) */}
      <section className="panel p-4" aria-label="Messages">
        <div className="label">Messages</div>
        <Inbox max={5} />
      </section>
    </Frame>
  );
}

/** "Chat with Mika": your private conversation with your adventure friend, and how many are unread. */
function PartnerChat({ partnerId, name }: { partnerId: string; name: string }) {
  const messaging = useMessaging();
  const { conversations } = useConversations();
  const unread = conversations.find((c) => c.otherId === partnerId)?.unread ?? 0;
  return (
    <span className="relative inline-flex w-full sm:w-auto">
      <Button size="sm" variant="free" icon="chat" className="w-full sm:w-auto" onClick={() => messaging.openThread(partnerId)}>
        Chat with {name}
      </Button>
      {unread > 0 && (
        <span className="badge pointer-events-none absolute -right-2 -top-2" aria-label={`${unread} unread`}>
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </span>
  );
}

/** One of the two people: their picture, who they are, what they like. */
function PersonCard({ who, id, level }: { who: string; id: string | null; level: number }) {
  const h = hero(id);
  return (
    <div className="slot flex items-center gap-3 px-3 py-3">
      <HeroPortrait id={id} size={56} full />
      <div className="min-w-0 flex-1">
        <div className="text-[16px] text-ink-faint">{who === "You" ? "You are" : `${who} is`}</div>
        <div className="font-display text-[12px] text-ink">{h ? h.fullName : "not chosen yet"}</div>
        {h && <p className="text-ink-dim">{h.blurb}</p>}
        {h && <p className="text-[16px] text-ink-faint">Likes: {h.likes} · Level {level}</p>}
      </div>
    </div>
  );
}

function HeroChip({ name, playerHero, level }: { name: string; playerHero: Parameters<typeof HeroPortrait>[0]["id"]; level: number }) {
  return (
    <span className="flex items-center gap-2">
      <HeroPortrait id={playerHero} size={44} />
      <span>
        <span className="block text-ink">{name}</span>
        <span className="block text-[15px] text-ink-faint">
          {playerHero ? `as ${hero(playerHero)?.name} · Lv ${level}` : "choosing who to be"}
          {playerHero && prestige(level) > 0 && <PrestigeBadge n={prestige(level)} small />}
        </span>
      </span>
    </span>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-3 py-4 sm:px-5 sm:py-6">
      <Link href="/adventure" className="btn-ghost">
        <PixelIcon name="left" size={12} />
        Adventures
      </Link>
      {children}
    </main>
  );
}

/** A little scene for the adventure: a hero setting out with a map. */
export function AdventurePicture({ size = 56 }: { size?: number }) {
  return (
    <span className="inline-flex items-end gap-1" aria-hidden="true">
      <HeroPortrait id="june" size={size} />
      <span className="adventure-flag text-[28px] leading-none">🗺️</span>
    </span>
  );
}

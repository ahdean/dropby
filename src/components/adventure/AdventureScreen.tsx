"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AdventureGame, AdventurePicture } from "./AdventureGame";
import { NatureCard } from "./nature/NatureCard";
import { HeroPortrait } from "./HeroPortrait";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { lookOf } from "@/lib/adventure/looks";
import { storyStatus } from "@/lib/adventure/state";
import { ADVENTURES_NOT_SET_UP, partnerOf, stateOf, useAdventureActions, useAdventures } from "@/lib/data/adventures";
import { useMe, useProfiles } from "@/lib/data/profiles";
import { RememberIn } from "@/lib/remember";
import { useSession } from "@/lib/data/session";
import { useConnections } from "@/lib/data/social";

/**
 * Adventures: games you play with a friend, each whenever you're free. The
 * list of yours (and invitations), and starting a new one with a friend.
 * With ?id=…, one adventure.
 */
export function AdventureScreen() {
  const params = useSearchParams();
  const id = params.get("id");
  const { userId } = useSession();
  const { adventures, isLoading, notSetUp } = useAdventures();
  const { byId: profiles } = useProfiles();
  const { connectionIds } = useConnections();
  const { me } = useMe();
  const actions = useAdventureActions(me?.name?.split(" ")[0] ?? "");
  const { toastError } = useFeedback();
  const router = useRouter();
  const [starting, setStarting] = useState<string | null>(null);

  if (id) {
    const row = adventures.find((a) => a.id === id);
    if (row)
      return (
        <RememberIn value={`adventure:${row.id}`}>
          <AdventureGame key={row.id} row={row} />
        </RememberIn>
      );
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 space-y-3 px-3 py-4 sm:px-5 sm:py-6">
        <Link href="/adventure" className="btn-ghost">
          <PixelIcon name="left" size={12} />
          Adventures
        </Link>
        <p className={isLoading ? "animate-blink text-ink-dim" : "text-ink-dim"}>{isLoading ? "Loading…" : "This adventure isn't there any more."}</p>
      </main>
    );
  }

  const name = (uid: string) => profiles.get(uid)?.name ?? "A friend";
  const invitations = adventures.filter((a) => a.status === "invited" && a.partner_id === userId);
  const waiting = adventures.filter((a) => a.status === "invited" && a.created_by === userId);
  const active = adventures.filter((a) => a.status === "active");
  const busyWith = new Set(adventures.filter((a) => a.status !== "ended").map((a) => partnerOf(a, userId)));
  const friends = connectionIds.filter((fid) => !busyWith.has(fid)).map((fid) => profiles.get(fid)).filter((p) => p !== undefined);

  const start = async (friendId: string) => {
    setStarting(friendId);
    try {
      const newId = await actions.start(friendId);
      router.push(`/adventure?id=${newId}`);
    } catch (error) {
      toastError(error);
    } finally {
      setStarting(null);
    }
  };

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-3 py-4 sm:px-5 sm:py-6">
      <Link href="/" className="btn-ghost">
        <PixelIcon name="left" size={12} />
        Calendar
      </Link>

      <section className="panel flex items-center gap-4 p-4">
        <AdventurePicture />
        <div className="min-w-0">
          <h1 className="font-display text-[14px] text-ink">Adventures</h1>
          <p className="text-ink-dim">
            Start an adventure with a friend: it begins straight away, and they&apos;re told. Each of you picks a hero; what happens comes from the
            two of you together. Play whenever you&apos;re free: the story, the arena, training and building your village.
          </p>
        </div>
      </section>

      {notSetUp ? (
        <p className="text-locked" role="alert">
          {ADVENTURES_NOT_SET_UP}
        </p>
      ) : isLoading ? (
        <p className="animate-blink text-ink-dim">Loading…</p>
      ) : (
        <>
          {invitations.length > 0 && (
            <section className="panel p-4" aria-label="Invitations">
              <div className="label">Invitations</div>
              <ul className="space-y-2">
                {invitations.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-3">
                    <Avatar person={profiles.get(a.created_by)} size={32} />
                    <span className="min-w-0 flex-1 text-ink">{name(a.created_by)} wants to start an adventure with you</span>
                    <Link href={`/adventure?id=${a.id}`} className="btn btn-sm tile tile-join">
                      See it
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="panel p-4" aria-label="Your adventures">
            <div className="label">Your adventures</div>
            {active.length === 0 && waiting.length === 0 ? (
              <p className="text-ink-dim">None yet. Start one with a friend below.</p>
            ) : (
              <ul className="space-y-2">
                {active.map((a) => {
                  const s = stateOf(a);
                  const partner = partnerOf(a, userId);
                  const yours = s.players[userId];
                  const theirs = s.players[partner];
                  const yourTurn = storyStatus(s, userId).yourTurn;
                  return (
                    <li key={a.id}>
                      <Link href={`/adventure?id=${a.id}`} className="slot flex items-center gap-3 px-3 py-2 hover:bg-panel-3">
                        <HeroPortrait look={lookOf(yours)} size={40} />
                        <HeroPortrait look={lookOf(theirs)} size={40} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-ink">With {name(partner)}</span>
                          <span className="block truncate text-[16px] text-ink-dim">
                            {lookOf(yours) ? `Lv ${yours.level}` : "Make your character"}
                            {yourTurn && <span className="text-locked"> · your turn in the story</span>}
                          </span>
                        </span>
                        <PixelIcon name="right" size={12} className="text-ink-faint" />
                      </Link>
                    </li>
                  );
                })}
                {waiting.map((a) => (
                  <li key={a.id} className="slot flex items-center gap-3 px-3 py-2">
                    <Avatar person={profiles.get(a.partner_id)} size={32} />
                    <span className="min-w-0 flex-1 text-ink-dim">Waiting for {name(a.partner_id)} to say yes</span>
                    <Button
                      size="sm"
                      variant="dark"
                      onClick={async () => {
                        try {
                          await actions.remove(a.id);
                        } catch (error) {
                          toastError(error);
                        }
                      }}
                    >
                      Cancel
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel p-4" aria-label="Start an adventure">
            <div className="label">Start an adventure with…</div>
            {friends.length === 0 ? (
              <p className="text-ink-dim">
                {connectionIds.length === 0 ? (
                  <>
                    Connect with friends first (<Link href="/connections" className="link">Connections</Link>).
                  </>
                ) : (
                  "You have an adventure going with every friend."
                )}
              </p>
            ) : (
              <ul className="space-y-2">
                {friends.map((f) => (
                  <li key={f!.id} className="flex items-center gap-3">
                    <Avatar person={f} size={32} />
                    <span className="min-w-0 flex-1 truncate text-ink">{f!.name}</span>
                    <Button size="sm" variant="join" icon="plus" busy={starting === f!.id} onClick={() => void start(f!.id)}>
                      Start
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      <NatureCard userId={userId} />
    </main>
  );
}

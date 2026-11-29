"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState, useSyncExternalStore, type ChangeEvent } from "react";
import { PersonRow, Section } from "./parts";
import { Button } from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { contactNumbers, contactPicker, pickContacts } from "@/lib/contacts";
import { createInvite, useInvites } from "@/lib/data/events";
import {
  FIND_NOT_SET_UP,
  findPeopleByPhone,
  storedForm,
  useConnectionRequests,
  useRequestActions,
  type FoundPerson,
  type FoundStatus,
} from "@/lib/data/find-people";
import { keys } from "@/lib/data/keys";
import { useMe } from "@/lib/data/profiles";
import { useSession } from "@/lib/data/session";
import { getSiteUrl } from "@/lib/env";
import { formatUsPhone, formatUsPhoneInput, normalizeUsPhone } from "@/lib/phone";
import { inviteMessage, inviteUrl, smsHref } from "@/lib/share";
import { useZone } from "@/lib/zone";

/** Someone found, with what they're called in your contacts (if they came from there). */
type Match = FoundPerson & { contactName?: string };

/** What a typed number turned out to be. */
type Lookup = { phone: string } & ({ kind: "person"; person: Match } | { kind: "nobody"; message: string } | { kind: "you" });

const noSubscribe = () => () => {};
/** Phones (touch screens) open Messages for a text; computers copy the invite instead. */
const isTouch = () => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/**
 * Invite someone by phone number: type it, and if they're on wheet they show
 * up with Connect (a request they accept); if not, one tap texts them an
 * invite (Messages opens with it written and addressed). On phones that can
 * share their contacts with a website (Chrome on Android), you can also pick
 * people from your contacts.
 */
export function FindPeople() {
  const { toast, toastError } = useFeedback();
  const actions = useRequestActions();
  const queryClient = useQueryClient();
  const { phone: myPhone } = useSession();
  const { me } = useMe();
  const zone = useZone();
  const links = useInvites(null, true);
  const [number, setNumber] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [searching, setSearching] = useState(false);
  const [fromContacts, setFromContacts] = useState<{ found: Match[]; missing: number } | null>(null);
  const [status, setStatus] = useState<Record<string, FoundStatus>>({});
  const [busy, setBusy] = useState<string | null>(null);
  // Only on phones whose browser offers its contact picker; never on the server.
  const hasPicker = useSyncExternalStore(noSubscribe, () => contactPicker() !== null, () => false);
  const touch = useSyncExternalStore(noSubscribe, isTouch, () => true);

  const statusOf = (p: Match) => status[p.id] ?? p.status;

  /** The invite text, with a connect link: your newest one that still has a week to run, or a new one. */
  const inviteText = async (): Promise<string> => {
    const weekAhead = Date.now() + 7 * 24 * 3600_000;
    const fresh = (links.data ?? []).find((link) => Date.parse(link.expires_at) > weekAhead);
    const token = fresh?.token ?? (await createInvite(null));
    if (!fresh) void queryClient.invalidateQueries({ queryKey: keys.invites(null) });
    const origin = getSiteUrl() ?? window.location.origin;
    return inviteMessage({ inviterName: me?.name ?? "", block: null, zone, url: inviteUrl(origin, token) });
  };

  const lookUp = async (phone: string) => {
    if (myPhone && storedForm(myPhone) === storedForm(phone)) {
      setLookup({ phone, kind: "you" });
      return;
    }
    setSearching(true);
    try {
      const [found] = await findPeopleByPhone([phone]);
      // Not on wheet: get the invite ready now, so one tap sends it.
      setLookup(found ? { phone, kind: "person", person: found } : { phone, kind: "nobody", message: await inviteText() });
    } catch (error) {
      toastError(error);
    } finally {
      setSearching(false);
    }
  };

  const onNumber = (event: ChangeEvent<HTMLInputElement>) => {
    const value = formatUsPhoneInput(event.target.value);
    setNumber(value);
    const phone = normalizeUsPhone(value);
    // A whole number: look it up straight away.
    if (phone && phone !== lookup?.phone) void lookUp(phone);
    if (!phone) setLookup(null);
  };

  const copyInvite = async (message: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(message);
      toast(`Invite copied: paste it into a text to ${formatUsPhone(phone)}`, "success");
    } catch {
      toast("Couldn't copy. Use Invite a friend by text instead.", "error");
    }
  };

  const connect = async (p: Match) => {
    setBusy(p.id);
    try {
      const result = await actions.request(p.id);
      setStatus((s) => ({ ...s, [p.id]: result }));
      toast(result === "connected" ? `You're connected with ${p.name}` : `Asked ${p.name} to connect`, "success");
    } catch (error) {
      toastError(error);
    } finally {
      setBusy(null);
    }
  };

  const accept = async (p: Match) => {
    setBusy(p.id);
    try {
      await actions.answer(p.id, true);
      setStatus((s) => ({ ...s, [p.id]: "connected" }));
      toast(`You're connected with ${p.name}`, "success");
    } catch (error) {
      toastError(error);
    } finally {
      setBusy(null);
    }
  };

  const chooseContacts = async () => {
    let numbers: Map<string, string>;
    try {
      numbers = contactNumbers(await pickContacts());
    } catch {
      return; // closed the picker
    }
    if (numbers.size === 0) return;
    setSearching(true);
    try {
      const names = new Map([...numbers].map(([phone, name]) => [storedForm(phone), name]));
      const found = await findPeopleByPhone([...numbers.keys()]);
      const matches = found.map((p) => ({ ...p, contactName: names.get(p.phone) })).sort((a, b) => a.name.localeCompare(b.name));
      setFromContacts({ found: matches, missing: numbers.size - found.length });
    } catch (error) {
      toastError(error);
    } finally {
      setSearching(false);
    }
  };

  const row = (p: Match) => {
    const s = statusOf(p);
    return (
      <PersonRow key={p.id} person={p} detail={p.contactName && p.contactName !== p.name ? `${p.contactName} in your contacts` : "is on wheet"}>
        {s === "none" && (
          <Button size="sm" variant="join" icon="plus" busy={busy === p.id} onClick={() => void connect(p)}>
            Connect
          </Button>
        )}
        {s === "incoming" && (
          <Button size="sm" variant="join" icon="check" busy={busy === p.id} onClick={() => void accept(p)}>
            Accept
          </Button>
        )}
        {s === "requested" && <span className="text-[17px] text-ink-faint">Asked ✓</span>}
        {s === "connected" && <span className="text-[17px] text-join">Connected</span>}
      </PersonRow>
    );
  };

  const toAsk = fromContacts?.found.filter((p) => statusOf(p) === "none") ?? [];

  return (
    <Section id="find" title="Invite by phone number">
      <div className="space-y-3">
        <div>
          <label htmlFor="find-number" className="label">
            Their phone number
          </label>
          <input
            id="find-number"
            className="field"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="(555) 555-5555"
            value={number}
            onChange={onNumber}
          />
        </div>

        {searching && <p className="animate-blink text-ink-dim">Looking…</p>}
        {!searching && !lookup && !fromContacts && (
          <p className="text-[17px] text-ink-faint">
            If they&apos;re on wheet, you&apos;ll see them and can connect. If not, you can text them an invite.
          </p>
        )}
        {!searching && lookup?.kind === "you" && <p className="text-ink-dim">That&apos;s your own number.</p>}
        {!searching && lookup?.kind === "person" && <ul>{row(lookup.person)}</ul>}
        {!searching && lookup?.kind === "nobody" && (
          <div className="space-y-2">
            <p className="text-ink-dim">Not on wheet yet. When they sign up from your invite, you&apos;re connected.</p>
            {touch ? (
              <a href={smsHref(lookup.message, lookup.phone)} className="btn tile tile-join w-full sm:w-auto">
                Text them an invite
              </a>
            ) : (
              <Button variant="join" icon="copy" onClick={() => void copyInvite(lookup.message, lookup.phone)}>
                Copy the invite
              </Button>
            )}
          </div>
        )}

        {hasPicker && (
          <div className="space-y-2 border-t-2 border-black pt-3">
            <Button variant="free" icon="users" onClick={() => void chooseContacts()}>
              Choose from your contacts
            </Button>
            {fromContacts && (
              <>
                {fromContacts.found.length === 0 ? (
                  <p className="text-ink-dim">None of them are on wheet yet.</p>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="label !mb-0">On wheet ({fromContacts.found.length})</span>
                      {toAsk.length > 1 && (
                        <Button
                          size="sm"
                          variant="join"
                          icon="plus"
                          busy={busy !== null}
                          onClick={async () => {
                            for (const p of toAsk) await connect(p);
                          }}
                        >
                          Connect with all {toAsk.length}
                        </Button>
                      )}
                    </div>
                    <ul className="divide-y-2 divide-black">{fromContacts.found.map(row)}</ul>
                  </>
                )}
                {fromContacts.missing > 0 && (
                  <p className="text-[17px] text-ink-dim">
                    {fromContacts.missing} {fromContacts.missing === 1 ? "isn't" : "aren't"} on wheet yet: type a number above to text an invite.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        <p className="text-[16px] text-ink-faint">
          Only whole numbers are looked up, and they aren&apos;t saved. Connecting sends a request they accept.
        </p>
      </div>
    </Section>
  );
}

/** Requests to connect: yours to answer, and theirs you're waiting on. */
export function ConnectionRequests() {
  const { incoming, outgoing, notSetUp } = useConnectionRequests();
  const actions = useRequestActions();
  const { toast, toastError } = useFeedback();
  const [busy, setBusy] = useState<string | null>(null);

  if (notSetUp) {
    return (
      <p className="text-locked" role="alert">
        {FIND_NOT_SET_UP}
      </p>
    );
  }
  if (incoming.length === 0 && outgoing.length === 0) return null;

  const run = async (id: string, work: () => Promise<void>, done?: string) => {
    setBusy(id);
    try {
      await work();
      if (done) toast(done, "success");
    } catch (error) {
      toastError(error);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Section id="requests" title="Requests" count={incoming.length + outgoing.length}>
      {incoming.length > 0 && (
        <ul className="divide-y-2 divide-black">
          {incoming.map((r) => (
            <PersonRow key={r.id} person={r} detail="wants to connect">
              <Button size="sm" variant="join" icon="check" busy={busy === r.id} onClick={() => void run(r.id, () => actions.answer(r.id, true), `You're connected with ${r.name}`)}>
                Accept
              </Button>
              <Button size="sm" variant="dark" disabled={busy === r.id} onClick={() => void run(r.id, () => actions.answer(r.id, false))}>
                Decline
              </Button>
            </PersonRow>
          ))}
        </ul>
      )}
      {outgoing.length > 0 && (
        <ul className={`divide-y-2 divide-black ${incoming.length > 0 ? "mt-2 border-t-2 border-black" : ""}`}>
          {outgoing.map((r) => (
            <PersonRow key={r.id} person={r} detail="hasn't accepted yet">
              <Button size="sm" variant="dark" busy={busy === r.id} onClick={() => void run(r.id, () => actions.cancel(r.id))}>
                Cancel
              </Button>
            </PersonRow>
          ))}
        </ul>
      )}
    </Section>
  );
}

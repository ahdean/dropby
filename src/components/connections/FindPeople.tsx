"use client";

import { useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { PersonRow, Section } from "./parts";
import { Button } from "@/components/ui/Button";
import { useFeedback } from "@/components/ui/Feedback";
import { contactNumbers, contactPicker, parseVCards, pickContacts, type Contact } from "@/lib/contacts";
import {
  FIND_NOT_SET_UP,
  findPeopleByPhone,
  storedForm,
  useConnectionRequests,
  useRequestActions,
  type FoundPerson,
  type FoundStatus,
} from "@/lib/data/find-people";
import { formatUsPhoneInput, normalizeUsPhone } from "@/lib/phone";

/** Someone found, with what they're called in your contacts (if they came from there). */
type Match = FoundPerson & { contactName?: string };

const noSubscribe = () => () => {};

/**
 * Find people already on wheet: type a number, or check your contacts (the
 * phone's contact picker where there is one, or a contacts file). Each match
 * gets Connect (a request they accept) or Accept (they asked you first).
 */
export function FindPeople({ onInvite }: { onInvite: (phone?: string) => void }) {
  const { toast, toastError } = useFeedback();
  const actions = useRequestActions();
  const [number, setNumber] = useState("");
  const [searching, setSearching] = useState(false);
  const [single, setSingle] = useState<{ phone: string; person: Match | null } | null>(null);
  const [fromContacts, setFromContacts] = useState<{ found: Match[]; missing: number } | null>(null);
  const [status, setStatus] = useState<Record<string, FoundStatus>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  // The contact picker is only on some phones; the server never has one.
  const hasPicker = useSyncExternalStore(noSubscribe, () => contactPicker() !== null, () => false);

  const statusOf = (p: Match) => status[p.id] ?? p.status;

  const lookUp = async (phone: string) => {
    setSearching(true);
    try {
      const [found] = await findPeopleByPhone([phone]);
      setSingle({ phone, person: found ?? null });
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
    if (phone && phone !== single?.phone) void lookUp(phone);
    if (!phone) setSingle(null);
  };

  const checkContacts = async (contacts: Contact[]) => {
    const numbers = contactNumbers(contacts);
    if (numbers.size === 0) {
      toast("No US phone numbers in those contacts.", "error");
      return;
    }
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

  const choose = async () => {
    try {
      await checkContacts(await pickContacts());
    } catch {
      // Closed the picker: nothing to do.
    }
  };

  const readFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    await checkContacts(parseVCards(await chosen.text()));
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

  const askAll = async (people: Match[]) => {
    for (const p of people) await connect(p);
  };

  const row = (p: Match) => {
    const s = statusOf(p);
    return (
      <PersonRow key={p.id} person={p} detail={p.contactName && p.contactName !== p.name ? `${p.contactName} in your contacts` : undefined}>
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
    <Section id="find" title="Find people on wheet">
      <div className="space-y-3">
        <div>
          <label htmlFor="find-number" className="label">
            Their phone number
          </label>
          <input
            id="find-number"
            className="field"
            inputMode="tel"
            autoComplete="off"
            placeholder="(555) 555-5555"
            value={number}
            onChange={onNumber}
          />
        </div>
        {searching && <p className="animate-blink text-ink-dim">Looking…</p>}
        {single && !searching && (
          single.person ? (
            <ul>{row(single.person)}</ul>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="min-w-0 flex-1 text-ink-dim">No one on wheet has that number yet.</p>
              <Button size="sm" variant="free" icon="send" onClick={() => onInvite(single.phone)}>
                Invite them by text
              </Button>
            </div>
          )
        )}

        <div className="flex flex-wrap items-center gap-2">
          {hasPicker && (
            <Button variant="free" icon="users" onClick={() => void choose()}>
              Choose from your contacts
            </Button>
          )}
          <Button variant={hasPicker ? "stone" : "free"} icon="users" onClick={() => file.current?.click()}>
            {hasPicker ? "Use a contacts file" : "Check your contacts (file)"}
          </Button>
          <input ref={file} type="file" accept=".vcf,text/vcard,text/x-vcard" className="sr-only" tabIndex={-1} aria-label="Contacts file" onChange={readFile} />
        </div>

        {fromContacts && (
          <div className="space-y-2">
            {fromContacts.found.length === 0 ? (
              <p className="text-ink-dim">None of those contacts are on wheet yet.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="label !mb-0">On wheet ({fromContacts.found.length})</span>
                  {toAsk.length > 1 && (
                    <Button size="sm" variant="join" icon="plus" busy={busy !== null} onClick={() => void askAll(toAsk)}>
                      Connect with all {toAsk.length}
                    </Button>
                  )}
                </div>
                <ul className="divide-y-2 divide-black">{fromContacts.found.map(row)}</ul>
              </>
            )}
            {fromContacts.missing > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 text-ink-dim">
                  {fromContacts.missing} {fromContacts.missing === 1 ? "contact isn't" : "contacts aren't"} on wheet yet.
                </p>
                <Button size="sm" variant="free" icon="send" onClick={() => onInvite()}>
                  Invite someone
                </Button>
              </div>
            )}
          </div>
        )}

        <details className="text-[17px] text-ink-dim">
          <summary className="cursor-pointer text-ink-faint">Where do I get a contacts file? And is this private?</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <span className="text-ink">iPhone (iCloud):</span> on a computer, open icloud.com → Contacts, select all, then Export vCard.
            </li>
            <li>
              <span className="text-ink">Mac:</span> in Contacts, select all, then File → Export → Export vCard.
            </li>
            <li>
              <span className="text-ink">Android / Google:</span> contacts.google.com → Export → vCard.
            </li>
            <li>
              Only exact numbers are looked up, and they aren&apos;t saved. People who&apos;d rather not be found can switch it off on their Profile.
              Finding someone doesn&apos;t connect you: they get a request to accept.
            </li>
          </ul>
        </details>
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

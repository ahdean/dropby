"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type FocusEvent, type KeyboardEvent } from "react";
import { lookUpMapsPlace } from "@/app/(app)/maps-actions";
import { PixelIcon } from "@/components/ui/PixelIcon";
import {
  MAX_LOCATION,
  findMapsLink,
  isShortMapsLink,
  joinLocation,
  linkForDisplay,
  mapsUrlFor,
  placeNameFromMapsUrl,
  readPastedLocation,
  shortPlaceName,
  splitLocation,
} from "@/lib/maps";

/** The words as they are stored: single spaces, none at the ends (as joinLocation keeps them). */
function tidyWords(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_LOCATION);
}

/**
 * A place: the words people see ("Joe's Pizza, 7 Carmine St") and, if one
 * was pasted, a Google Maps pin, shown separately underneath as a "Map pin"
 * card (Open, ✕). The two are stored together in one piece of text (see
 * lib/maps.ts); `value` and `onChange` deal in that text.
 *
 * Pasting a Google Maps link (on its own, or the name-address-link text the
 * Maps app copies) pins the place and fills in its name: from the pasted
 * words, from the link itself, or by asking Google (short links). If no name
 * can be found, the box asks for one. Without a pin, the Maps button next to
 * the box looks up what is typed (or opens Google Maps to find a place).
 */
export function LocationField({
  id,
  value,
  onChange,
  placeholder = "Name or address, or paste a Google Maps link",
  list,
  required = false,
  autoFocus = false,
  mapsSteps = false,
  suggestions = [],
  onManage,
  compact = false,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Id of a <datalist> of suggestions. */
  list?: string;
  required?: boolean;
  autoFocus?: boolean;
  /**
   * Show the three steps for adding a place from Google Maps above the box
   * (1 find it in Google Maps, 2 Share → Copy link, 3 paste it here), with a
   * button that reads the copied link, instead of the Maps button beside it.
   */
  mapsSteps?: boolean;
  /**
   * Places to offer in a list under the box: all of them when you click into
   * the empty box, the ones that match as you type. Picking one fills the box.
   */
  suggestions?: { key: string; label: string; detail?: string; value: string; saved?: boolean }[];
  /** A "Manage saved places" link at the bottom of that list. */
  onManage?: () => void;
  /** Leave out the how-to line under the box (only news, such as "Pinned", shows): for small spaces. */
  compact?: boolean;
}) {
  const { label, link } = splitLocation(value);
  /**
   * The words exactly as typed. What is stored is tidied (no space at the end),
   * so the box shows this instead while it still says the same thing; otherwise
   * a space typed at the end would vanish at once.
   */
  const [typedText, setTypedText] = useState<string | null>(null);
  const shownText = typedText !== null && tidyWords(typedText) === label ? typedText : label;
  /** Gone to Google Maps from the Maps button: on coming back, offer to paste what was copied there. */
  const [wentToMaps, setWentToMaps] = useState(false);
  const [backFromMaps, setBackFromMaps] = useState(false);
  /** A pin just arrived: the card says so loudly for a moment. */
  const [justPinned, setJustPinned] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  /** A word about the last "Paste it here" that did not work. */
  const [note, setNote] = useState<string | null>(null);
  /** The list of places under the box is open (the box, or something in the list, has focus). */
  const [listOpen, setListOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  // The latest text, for a name that arrives after a lookup.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  // Back from Google Maps (the app, or another tab): offer to paste the place.
  useEffect(() => {
    if (!wentToMaps) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") setBackFromMaps(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [wentToMaps]);
  useEffect(() => {
    if (!justPinned) return;
    const timer = window.setTimeout(() => setJustPinned(false), 4000);
    return () => window.clearTimeout(timer);
  }, [justPinned]);

  const needsName = Boolean(link) && label === "" && !lookingUp;

  /** A name was filled in for you: the box glows for a moment, so you notice. */
  const flash = () =>
    input.current?.animate(
      [{ boxShadow: "0 0 0 3px var(--color-join)" }, { boxShadow: "0 0 0 3px var(--color-join)", offset: 0.6 }, { boxShadow: "0 0 0 0 transparent" }],
      { duration: 1200 },
    );
  /** No name could be found: put the cursor in the box to type one. */
  const askForName = () => input.current?.focus();

  /** A new pin, with the words that came with it (if any). */
  const pin = (newLink: string, words: string) => {
    const keepTyped = label !== "" && !link; // a name typed before the link was pasted stays
    const name = words || (keepTyped ? label : "") || shortPlaceName(placeNameFromMapsUrl(newLink) ?? "");
    setTypedText(null);
    setBackFromMaps(false);
    setWentToMaps(false);
    setNote(null);
    setJustPinned(true);
    onChange(joinLocation(name, newLink));
    if (name) {
      if (!keepTyped || words) flash();
      return;
    }
    if (!isShortMapsLink(newLink)) {
      askForName();
      return;
    }
    setLookingUp(true);
    lookUpMapsPlace(newLink)
      .then(({ name: found }) => {
        const now = splitLocation(latest.current);
        if (now.link !== newLink || now.label !== "") return; // changed meanwhile
        if (found) {
          onChange(joinLocation(shortPlaceName(found), newLink));
          flash();
        } else {
          askForName();
        }
      })
      .catch(askForName)
      .finally(() => setLookingUp(false));
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    const pasted = readPastedLocation(text);
    if (!pasted.link) return; // ordinary text: the box takes it as usual
    event.preventDefault();
    // Several lines (name, then full address, then link) is what the Maps app copies: keep the name and street.
    pin(pasted.link, /\n/.test(text.trim()) ? shortPlaceName(pasted.words) : pasted.words);
  };

  const onType = (text: string) => {
    // A link that arrives without a paste (dragged in, or a suggestion picked from the list).
    if (findMapsLink(text)) {
      const pasted = readPastedLocation(text);
      if (pasted.link) {
        pin(pasted.link, pasted.words);
        return;
      }
    }
    setTypedText(text);
    onChange(joinLocation(text, link));
  };

  const removePin = () => {
    setJustPinned(false);
    onChange(joinLocation(label, null));
  };

  /** "Paste it here": read what was copied in Google Maps (the browser may ask first). */
  const pasteFromClipboard = async () => {
    setNote(null);
    let text: string;
    try {
      text = await navigator.clipboard.readText();
    } catch {
      setNote("This browser didn't let wheet read what you copied. Paste it into the box below instead (press and hold, then Paste).");
      input.current?.focus();
      return;
    }
    const pasted = readPastedLocation(text);
    if (!pasted.link) {
      setNote("No Google Maps link was copied. In Google Maps, tap the place, then Share, then Copy link.");
      return;
    }
    pin(pasted.link, /\n/.test(text.trim()) ? shortPlaceName(pasted.words) : pasted.words);
  };

  // The places to offer: every one while the box is empty, otherwise those whose words match what is typed.
  const typed = label.trim().toLowerCase();
  const matches = link
    ? []
    : suggestions.filter(
        (s) => typed === "" || ((s.label.toLowerCase().includes(typed) || (s.detail ?? "").toLowerCase().includes(typed)) && s.label.toLowerCase() !== typed),
      );
  const showList = listOpen && (matches.length > 0 || (typed === "" && !link && Boolean(onManage)));

  const pickSuggestion = (value: string) => {
    setTypedText(null);
    onChange(value);
    setListOpen(false);
    flash();
  };
  // Keep the list while focus moves between the box and the list; close it when focus leaves both.
  const onBlurWithin = (event: FocusEvent<HTMLDivElement>) => {
    if (!wrapper.current?.contains(event.relatedTarget as Node | null)) setListOpen(false);
  };
  const onKeyDownWithin = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && listOpen) {
      event.preventDefault();
      event.stopPropagation(); // close the list, not the window around it
      setListOpen(false);
    }
  };

  return (
    <div>
      {mapsSteps && !link && (
        <ol className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[16px] text-ink-dim" aria-label="Add a place from Google Maps">
          <li>
            <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className="btn btn-sm tile tile-dark">
              <PixelIcon name="pin" size={11} />
              1. Find it on Google Maps
            </a>
          </li>
          <li>2. Share → Copy link</li>
          <li>
            <button type="button" className="btn btn-sm tile tile-join" onClick={() => void pasteFromClipboard()}>
              3. Paste it here
            </button>
          </li>
        </ol>
      )}
      <div ref={wrapper} className="relative flex items-stretch gap-2" onBlur={onBlurWithin} onKeyDown={onKeyDownWithin}>
        <input
          ref={input}
          id={id}
          className={`field min-w-0 flex-1 ${needsName ? "!border-locked" : link ? "location-pinned !pl-9" : ""}`}
          value={shownText}
          placeholder={lookingUp ? "Finding the place's name…" : needsName ? "Type a name for this place" : placeholder}
          list={list}
          autoComplete="off"
          required={required}
          autoFocus={autoFocus}
          onPaste={onPaste}
          onChange={(e) => {
            onType(e.target.value);
            setListOpen(true);
          }}
          onFocus={() => setListOpen(true)}
          onClick={() => setListOpen(true)}
        />
        {/* pinned from Google Maps: a green pin inside the box, so it shows at a glance */}
        {link && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-join" aria-hidden="true">
            <PixelIcon name="pin" size={15} />
          </span>
        )}
        {!link && !mapsSteps && backFromMaps && (
          // Back from Google Maps: read what was copied there (a tap is needed for the browser to allow it).
          <button type="button" className="btn tile tile-join shrink-0 !px-3" onClick={() => void pasteFromClipboard()}>
            <PixelIcon name="pin" size={13} />
            Paste
          </button>
        )}
        {!link && !mapsSteps && !backFromMaps && (
          // Opens Google Maps (the app, on a phone that has it): searching for what is typed, or to find a place.
          <a
            href={mapsUrlFor(value)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn tile tile-dark shrink-0 !px-3"
            title={label ? "Look this up in Google Maps" : "Find a place in Google Maps"}
            onClick={() => setWentToMaps(true)}
          >
            <PixelIcon name="pin" size={13} />
            Maps
          </a>
        )}
        {showList && (
          <ul
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto border-2 border-black bg-panel shadow-lg"
            role="listbox"
            aria-label="Places"
          >
            {matches.map((s) => (
              <li key={s.key}>
                <button
                  type="button"
                  role="option"
                  aria-selected={false}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pickSuggestion(s.value)}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-panel-3 focus:bg-panel-3"
                >
                  <PixelIcon name={s.saved ? "pin" : "clock"} size={12} className={`shrink-0 ${s.saved ? "text-join" : "text-ink-faint"}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-ink">{s.label}</span>
                    {s.detail && <span className="block truncate text-[15px] text-ink-faint">{s.detail}</span>}
                  </span>
                </button>
              </li>
            ))}
            {onManage && typed === "" && (
              <li className="border-t-2 border-black">
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setListOpen(false);
                    onManage();
                  }}
                  className="w-full px-3 py-2 text-left text-[16px] text-ink-dim hover:bg-panel-3"
                >
                  {matches.length === 0 ? "No saved places yet. Manage saved places" : "Manage saved places"}
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      {link ? (
        <div
          className={`location-pin-card mt-2 flex items-center gap-2 py-1.5 pl-2 pr-1 ${justPinned ? "animate-pop" : ""}`}
          role="group"
          aria-label="Picked in Google Maps"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center bg-join text-[color:var(--color-stone-ink)]" aria-hidden="true">
            <PixelIcon name="check" size={13} />
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-ink">
              {lookingUp ? <span className="animate-blink">From Google Maps · finding the name…</span> : justPinned ? "Got it! Pinned from Google Maps" : "Pinned from Google Maps"}
            </div>
            <div className="truncate text-[15px] text-ink-dim" title={link}>
              {label ? "Guests tap it for directions" : linkForDisplay(link)}
            </div>
          </div>
          <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-sm tile tile-dark shrink-0" title="Check the pin in Google Maps">
            Open
          </a>
          <button
            type="button"
            className="btn tile tile-dark !min-h-[32px] !w-8 shrink-0 !p-0"
            onClick={removePin}
            aria-label="Remove the map pin"
            title="Remove the map pin"
          >
            <PixelIcon name="x" size={11} />
          </button>
        </div>
      ) : null}

      <p className={`mt-1 text-[16px] text-ink-faint ${(compact || link) && !note && !lookingUp && !needsName && !backFromMaps ? "sr-only" : ""}`} role="status">
        {note && !link ? (
          <span className="text-locked">{note}</span>
        ) : lookingUp
          ? "Pinned. Getting the place's name from Google Maps…"
          : needsName
            ? "Pinned. Google didn't say what it's called: type a name above, so friends know where it is."
            : link
              ? "Guests see the name above; tapping it takes them to the pin."
              : backFromMaps
                ? "Copied a place in Google Maps (Share, then Copy link)? Tap Paste."
                : mapsSteps
                ? "Or type an address."
                : "To pin the exact spot: in Google Maps, tap the place, then Share, Copy link, and paste it here."}
      </p>
    </div>
  );
}

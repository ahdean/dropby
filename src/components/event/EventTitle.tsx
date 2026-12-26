"use client";

import { useLayoutEffect, useRef } from "react";
import { fontOf, inkOf, type EventStyle } from "@/lib/event-style";

/** The size of the title, given its font (fonts differ a lot in how big their letters look). */
function titleSize(style: EventStyle): number {
  return Math.round(40 * fontOf(style).size);
}

/**
 * The event's title, big, in its chosen font and colour, drawn straight onto
 * the background with a dark pixel shadow so it reads on anything. Editable
 * (for the host) it is a box that grows with the words. No lines under it:
 * the browser's red spelling squiggle is off (names, jokes and places are
 * rarely in its dictionary), and there is no rule under the box.
 */
export function EventTitle({
  text,
  style,
  onChange,
  placeholder = "Untitled event",
  id,
}: {
  text: string;
  style: EventStyle;
  /** Given: the host can type here. */
  onChange?: (text: string) => void;
  placeholder?: string;
  id?: string;
}) {
  const font = fontOf(style);
  const ink = inkOf(style);
  const css = { fontFamily: font.family, fontSize: titleSize(style), color: ink.color, lineHeight: 1.15 };
  const box = useRef<HTMLTextAreaElement>(null);
  // Grow with the words. Measured again a moment later and once the font has
  // loaded: the page may not be showing yet the first time (it measures 0 then).
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      if (el.scrollHeight > 0) el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    const frame = requestAnimationFrame(fit);
    void document.fonts?.ready.then(fit);
    return () => cancelAnimationFrame(frame);
  }, [text, font.id]);

  if (!onChange) {
    return (
      <h1 className="event-title-ink break-words text-center" style={css}>
        {text || placeholder}
      </h1>
    );
  }
  return (
    <textarea
      ref={box}
      id={id}
      aria-label="Title"
      rows={1}
      maxLength={80}
      value={text}
      placeholder={placeholder}
      spellCheck={false}
      // (the same for the writing-helper add-ons people have in their browsers)
      data-gramm="false"
      data-ms-editor="false"
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      className="event-title-ink event-title-input block w-full resize-none overflow-hidden border-0 bg-transparent px-1 text-center outline-none"
      style={css}
    />
  );
}

"use client";

import { useState } from "react";
import { MARA_ICONS } from "@/components/mara/icon-set";
import { FAVORITE_ICONS, ICON_GROUPS, MAX_ICONS, iconAsText, isDoorIcon, joinIcons, maraIconId, splitIcons, toggleIcon } from "@/lib/event-icon";
import { EventIcon } from "./EventIcon";
import { PixelIcon } from "./PixelIcon";

/**
 * Choose the icon or icons for a hosted event.
 *
 * Tap an icon to add it; tap it again to take it off. The first one is the
 * main icon: it suggests the title and is the one shown where space is tight.
 * It opens on the whole list of regular emoji (the popular ones first), with a
 * box for typing any other. wheet's own pictures (the door, the maras) aren't
 * offered here any more, though events that already have one keep it. The
 * lists live in lib/event-icon.ts.
 */
/** What an icon is called for screen readers: the mara's name, or the emoji itself. */
function iconName(icon: string): string {
  const id = maraIconId(icon);
  const mara = id ? MARA_ICONS.find((m) => m.id === id) : undefined;
  return mara ? `mara: ${mara.name}` : iconAsText(icon);
}

export function EmojiPicker({
  value,
  onChange,
  id,
}: {
  value: string;
  onChange: (icons: string) => void;
  id?: string;
}) {
  const [full, setFull] = useState(false);
  // The example smiley goes away while the box is being typed in, so it is not mistaken for a choice.
  const [typing, setTyping] = useState(false);
  const selected = splitIcons(value);

  const toggle = (icon: string) => {
    const next = toggleIcon(selected, icon);
    // Unchanged means there was no room for another one.
    setFull(next.length === selected.length && !selected.includes(icon));
    onChange(joinIcons(next));
  };

  const choice = (icon: string, label: string, key: string) => {
    const on = selected.includes(icon);
    return (
      <button
        key={key}
        type="button"
        onClick={() => toggle(icon)}
        aria-label={label}
        title={label}
        aria-pressed={on}
        className={`flex aspect-square min-h-[40px] items-center justify-center hover:bg-panel-3 ${
          on ? "bg-panel-3 outline outline-2 outline-join" : ""
        }`}
      >
        <EventIcon value={icon} size={24} />
      </button>
    );
  };

  return (
    <div className="space-y-3">
      {/* what is chosen: the main icon large, then any others; tap one to remove it */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Chosen icons">
        {selected.map((icon, index) => (
          <button
            key={`${icon}-${index}`}
            type="button"
            onClick={() => toggle(icon)}
            aria-label={`Remove ${iconName(icon)}${index === 0 ? " (main icon)" : ""}`}
            title="Tap to remove"
            className={`tile relative flex shrink-0 items-center justify-center ${index === 0 ? "h-[52px] w-[52px]" : "h-10 w-10"}`}
          >
            <EventIcon value={icon} size={index === 0 ? 30 : 22} />
            {selected.length > 1 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center border border-black bg-panel-3 text-ink" aria-hidden="true">
                <PixelIcon name="x" size={8} />
              </span>
            )}
          </button>
        ))}
        <span className="text-[17px] text-ink-faint" role="status">
          {full
            ? selected.length >= MAX_ICONS
              ? `That's the most that fit (${MAX_ICONS}). Remove one to add another.`
              : "No room for another one. Remove one to add another."
            : selected.length > 1
              ? "The first is the main icon."
              : "Tap more icons below to add them."}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={id} className="text-[17px] text-ink-faint">
          Type any emoji
        </label>
        <input
          id={id}
          className="field !min-h-[40px] !w-24 text-center"
          // Whatever is typed is added to the chosen icons, and the box empties again.
          value=""
          onChange={(e) => {
            let next = selected;
            for (const icon of splitIcons(e.target.value)) {
              if (!next.includes(icon)) next = toggleIcon(next, icon);
            }
            setFull(false);
            onChange(joinIcons(next));
          }}
          placeholder={typing ? "" : "🙂"}
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          inputMode="text"
          autoComplete="off"
        />
      </div>

      {/* All of them, straight away: the popular ones first, then each group. */}
      <div className="slot max-h-[min(22rem,50vh)] overflow-y-auto p-2" role="group" aria-label="Icons">
        <div className="mb-2">
          <div className="label !mb-1">Popular</div>
          <div className="grid grid-cols-8 gap-1 sm:grid-cols-10">
            {FAVORITE_ICONS.filter((icon) => !isDoorIcon(icon.value)).map((icon) => choice(icon.value, icon.label, icon.value))}
          </div>
        </div>
        {ICON_GROUPS.map((group) => (
          <div key={group.label} className="mb-2">
            <div className="label !mb-1">{group.label}</div>
            <div className="grid grid-cols-8 gap-1 sm:grid-cols-10">
              {group.icons.map((icon, index) => choice(icon, icon, `${group.label}-${index}`))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

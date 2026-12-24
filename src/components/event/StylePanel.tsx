"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { ICON_GROUPS } from "@/lib/event-icon";
import { ANIMS, COLORS, FONTS, GRADIENTS, INKS, PATTERNS, SCENES, inkOf, type EventStyle } from "@/lib/event-style";
import { EventBackground } from "./EventBackground";
import { EVENT_FONT_VARIABLES } from "./fonts";

type Tab = "background" | "emoji" | "title";

/** More emoji for floating, on top of the event icon lists. */
const FLOAT_FAVOURITES = ["🎉", "🎈", "✨", "🥳", "💖", "🌸", "🍕", "🍾", "🔥", "⭐", "🌈", "🦋", "🍂", "❄️", "🎃", "🎄", "☀️", "🌊", "🪩", "🎶", "🍀", "👻", "💐", "🫧"];

/**
 * How the event's page looks, chosen while looking at it: a background (with
 * the ones that move first), an emoji floating over it, and the title's font
 * and colour. Every choice shows on the page straight away.
 */
export function StylePanel({
  value,
  onChange,
  pictureSrc,
  seed,
  title,
  onClose,
}: {
  value: EventStyle;
  onChange: (style: EventStyle) => void;
  /** The event's cover picture, offered as a background (blurred). */
  pictureSrc: string | null;
  seed: string;
  title: string;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>("background");
  const set = (patch: Partial<EventStyle>) => onChange({ ...value, ...patch });
  const ink = inkOf(value);

  const tile = (bg: string, label: string, preview: ReactNode, moving = false) => {
    const chosen = value.bg === bg || (!value.bg && bg === "cover" && pictureSrc !== null);
    return (
      <li key={bg}>
        <button
          type="button"
          onClick={() => set({ bg })}
          aria-pressed={chosen}
          title={label}
          className={`relative block aspect-[3/4] w-full overflow-hidden border-2 ${chosen ? "border-join outline outline-2 outline-join" : "border-black"}`}
        >
          {preview}
          {moving && (
            <span className="absolute right-1 top-1 bg-black/60 px-1 text-[13px] leading-tight text-white" aria-hidden="true">
              ▶
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1 text-[14px] leading-tight text-white">{label}</span>
        </button>
      </li>
    );
  };
  const swatch = (css: string, pixel = false) => (
    <span className="absolute inset-0" style={{ background: css, imageRendering: pixel ? "pixelated" : undefined }} />
  );
  const grid = (children: ReactNode) => <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">{children}</ul>;

  return (
    <Dialog
      open
      onClose={onClose}
      title="Customize"
      wide
      footer={
        <Button variant="free" icon="check" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className={`space-y-4 ${EVENT_FONT_VARIABLES}`}>
        <div role="tablist" aria-label="What to change" className="flex gap-2">
          {(
            [
              ["background", "Background"],
              ["emoji", "Emoji"],
              ["title", "Title"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`btn tile flex-1 ${tab === id ? "tile-join" : "tile-dark"}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "background" && (
          <div className="space-y-4">
            <section>
              <div className="label">Moving</div>
              {grid(
                <>
                  {ANIMS.map((a) =>
                    tile(`anim:${a.id}`, a.label, <EventBackground style={{ bg: `anim:${a.id}` }} pictureSrc={null} seed={seed} className="absolute inset-0" />, true),
                  )}
                  {SCENES.map((scene) => tile(`scene:${scene.id}`, scene.label, swatch(scene.css, true), true))}
                </>,
              )}
            </section>
            <section>
              <div className="label">Pictures</div>
              {grid(
                <>
                  {pictureSrc && tile("cover", "Your picture", <EventBackground style={{ bg: "cover" }} pictureSrc={pictureSrc} seed={seed} className="absolute inset-0" />)}
                  {PATTERNS.map((p) => tile(`pattern:${p.id}`, p.label, swatch(p.css.replace(/\d+px \d+px/, "48px 48px"), true)))}
                </>,
              )}
            </section>
            <section>
              <div className="label">Gradients</div>
              {grid(GRADIENTS.map((g) => tile(`gradient:${g.id}`, g.label, swatch(g.css))))}
            </section>
            <section>
              <div className="label">Colors</div>
              {grid(COLORS.map((c) => tile(`color:${c.id}`, c.label, swatch(c.css))))}
            </section>
          </div>
        )}

        {tab === "emoji" && <EmojiChooser value={value.emoji} onChange={(emoji) => set({ emoji })} />}

        {tab === "title" && (
          <div className="space-y-4">
            <section>
              <div className="label">Font</div>
              <ul className="grid grid-cols-3 gap-2">
                {FONTS.map((font) => {
                  const chosen = (value.font ?? "classic") === font.id;
                  return (
                    <li key={font.id}>
                      <button
                        type="button"
                        onClick={() => set({ font: font.id })}
                        aria-pressed={chosen}
                        className={`flex h-20 w-full flex-col items-center justify-center gap-1 border-2 bg-[#2a2440] px-1 ${chosen ? "border-join outline outline-2 outline-join" : "border-black"}`}
                      >
                        <span className="event-title-ink block max-w-full truncate" style={{ fontFamily: font.family, fontSize: 26 * font.size, color: ink.color, lineHeight: 1.1 }}>
                          {(title.trim() || "Party").slice(0, 10)}
                        </span>
                        <span className="text-[14px] text-white/80">{font.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section>
              <div className="label">Color</div>
              <ul className="flex flex-wrap gap-2">
                {INKS.map((option) => {
                  const chosen = ink.id === option.id;
                  return (
                    <li key={option.id}>
                      <button
                        type="button"
                        onClick={() => set({ ink: option.id })}
                        aria-pressed={chosen}
                        aria-label={option.label}
                        title={option.label}
                        className={`h-10 w-10 border-2 ${chosen ? "border-join outline outline-2 outline-join" : "border-black"}`}
                        style={{ background: option.color }}
                      />
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        )}
      </div>
    </Dialog>
  );
}

/** Pick any emoji to float up the page (or none): a few favourites, the usual lists, or type one. */
function EmojiChooser({ value, onChange }: { value: string | undefined; onChange: (emoji: string | undefined) => void }) {
  const [typed, setTyped] = useState("");
  const pick = (emoji: string) => onChange(emoji === value ? undefined : emoji);
  const button = (emoji: string) => (
    <li key={emoji}>
      <button
        type="button"
        onClick={() => pick(emoji)}
        aria-pressed={emoji === value}
        className={`flex h-11 w-11 items-center justify-center border-2 text-[24px] leading-none ${emoji === value ? "border-join bg-panel-3 outline outline-2 outline-join" : "border-transparent hover:border-black"}`}
      >
        {emoji}
      </button>
    </li>
  );
  return (
    <div className="space-y-3">
      <p className="text-[17px] text-ink-faint">It floats up the page, over the background. Tap it again to take it off.</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => onChange(undefined)} className={`btn btn-sm tile ${value ? "tile-dark" : "tile-join"}`}>
          <PixelIcon name="x" size={10} />
          None
        </button>
        <label className="flex items-center gap-2">
          <span className="sr-only">Type any emoji</span>
          <input
            className="field !w-28 !py-1 text-center text-[22px]"
            value={typed}
            placeholder="😀"
            maxLength={16}
            onChange={(e) => {
              setTyped(e.target.value);
              const emoji = [...e.target.value.trim()].join("");
              if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(emoji) && !/[\p{L}<>]/u.test(emoji)) onChange(emoji);
            }}
          />
          <span className="text-[16px] text-ink-faint">or type any</span>
        </label>
      </div>
      <ul className="flex flex-wrap gap-1">{FLOAT_FAVOURITES.map(button)}</ul>
      {ICON_GROUPS.map((group) => (
        <section key={group.label}>
          <div className="label !mb-1">{group.label}</div>
          <ul className="flex flex-wrap gap-1">{group.icons.map(button)}</ul>
        </section>
      ))}
    </div>
  );
}

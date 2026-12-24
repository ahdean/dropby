"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { PixelArt } from "@/components/mara/PixelArt";
import { EXAMPLES, LOOK_PARTS, SKINS, lookKey, randomLook, type ColourChoice, type Look, type LookPart } from "@/lib/adventure/looks";
import { lookPalette, lookSprite } from "./hero-art";

/** The creator's parts, in groups: a slider for each kind of thing, swatches for each colour. */
const GROUPS: { title: string; parts: { part: LookPart; kind: "slider" | "swatches" }[] }[] = [
  {
    title: "Face",
    parts: [
      { part: "skin", kind: "slider" },
      { part: "eyes", kind: "slider" },
      { part: "eyeColour", kind: "swatches" },
      { part: "mouth", kind: "slider" },
      { part: "cheeks", kind: "slider" },
    ],
  },
  {
    title: "Hair",
    parts: [
      { part: "hair", kind: "slider" },
      { part: "hairColour", kind: "swatches" },
      { part: "facialHair", kind: "slider" },
    ],
  },
  {
    title: "Clothes",
    parts: [
      { part: "top", kind: "slider" },
      { part: "topColour", kind: "swatches" },
      { part: "bottom", kind: "slider" },
      { part: "bottomColour", kind: "swatches" },
      { part: "shoes", kind: "slider" },
      { part: "shoeColour", kind: "swatches" },
    ],
  },
  {
    title: "Extras",
    parts: [
      { part: "hat", kind: "slider" },
      { part: "hatColour", kind: "swatches" },
      { part: "glasses", kind: "slider" },
      { part: "jewellery", kind: "slider" },
    ],
  },
];

const EXAMPLE_BY_KEY = new Map(EXAMPLES.map((e, i) => [lookKey(e.look), i]));

/**
 * Make your character: start from one of fifty people (step through them, or
 * jump to a random one), then change anything with the sliders and colours.
 * The picture updates as you go; `onSave` gets the look.
 */
export function CharacterCreator({
  start,
  onSave,
  onCancel,
  busy,
  saveLabel,
}: {
  start: Look | null;
  onSave: (look: Look) => void;
  onCancel?: () => void;
  busy: boolean;
  saveLabel: string;
}) {
  const [look, setLook] = useState<Look>(() => start ?? EXAMPLES[0].look);
  const [at, setAt] = useState(() => (start ? (EXAMPLE_BY_KEY.get(lookKey(start)) ?? 0) : 0));
  const example = EXAMPLE_BY_KEY.get(lookKey(look));

  const goTo = (i: number) => {
    const n = (i + EXAMPLES.length) % EXAMPLES.length;
    setAt(n);
    setLook(EXAMPLES[n].look);
  };
  const randomExample = () => {
    let n = at;
    while (n === at) n = Math.floor(Math.random() * EXAMPLES.length);
    goTo(n);
  };
  const set = (part: LookPart, value: number) => setLook((l) => ({ ...l, [part]: value }));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
        <div className="flex flex-col items-center gap-2 self-start sm:sticky sm:top-3">
          <div className="slot flex w-full justify-center bg-gradient-to-b from-sky-100 to-emerald-100 px-3 py-4">
            <PixelArt art={lookSprite(look)} palette={lookPalette(look)} size={132} title={example !== undefined ? EXAMPLES[example].name : "Your character"} className="pixelated" />
          </div>
          <div className="text-center" aria-live="polite">
            <div className="font-display text-[11px] text-ink">{example !== undefined ? EXAMPLES[example].name : "Your own look"}</div>
            <div className="text-[15px] text-ink-faint">{example !== undefined ? `Example ${example + 1} of ${EXAMPLES.length}` : `Started from ${EXAMPLES[at].name}`}</div>
          </div>
          <div className="flex w-full items-center gap-2">
            <Button size="sm" icon="left" aria-label="Previous example" onClick={() => goTo(at - 1)} />
            <Button size="sm" className="flex-1" onClick={randomExample}>
              🎲 Random person
            </Button>
            <Button size="sm" icon="right" aria-label="Next example" onClick={() => goTo(at + 1)} />
          </div>
          <Button size="sm" className="w-full" onClick={() => setLook(randomLook())}>
            ✨ Surprise me
          </Button>
        </div>

        <div className="space-y-4">
          {GROUPS.map((g) => (
            <section key={g.title} aria-label={g.title} className="space-y-2.5">
              <h3 className="font-display text-[10px] text-ink">{g.title}</h3>
              {g.parts.map(({ part, kind }) =>
                kind === "slider" ? <Slider key={part} part={part} value={look[part]} onChange={(v) => set(part, v)} /> : <Swatches key={part} part={part} value={look[part]} onChange={(v) => set(part, v)} />,
              )}
            </section>
          ))}
        </div>
      </div>

      <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-end gap-2 border-2 border-black bg-panel px-3 py-2 shadow-[0_3px_0_#0003]">
        {/* on a phone the big picture scrolls away: this one stays in sight while you change things */}
        <span className="mr-auto flex items-center gap-2 sm:hidden">
          <PixelArt art={lookSprite(look)} palette={lookPalette(look)} size={40} className="pixelated" />
          <span className="text-[15px] text-ink-dim">{example !== undefined ? EXAMPLES[example].name : "You"}</span>
        </span>
        {onCancel && (
          <Button variant="dark" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="join" icon="check" busy={busy} onClick={() => onSave(look)}>
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}

/** One kind of thing: its name and the choice, a slider, and arrows to step. */
function Slider({ part, value, onChange }: { part: LookPart; value: number; onChange: (v: number) => void }) {
  const { label, list } = LOOK_PARTS[part];
  const n = list.length;
  // the skin slider shows the tones along its track
  const track = useMemo<CSSProperties | undefined>(
    () => (part === "skin" ? ({ "--track": `linear-gradient(to right, ${SKINS.map((s) => s.hex).join(", ")})` } as CSSProperties) : undefined),
    [part],
  );
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] text-ink-dim">{label}</span>
        <span className="text-[15px] text-ink">{list[value]?.name}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className="look-step" aria-label={`Previous ${label.toLowerCase()}`} onClick={() => onChange((value - 1 + n) % n)}>
          ‹
        </button>
        <input
          type="range"
          className="look-range"
          style={track}
          min={0}
          max={n - 1}
          step={1}
          value={value}
          aria-label={label}
          aria-valuetext={list[value]?.name}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <button type="button" className="look-step" aria-label={`Next ${label.toLowerCase()}`} onClick={() => onChange((value + 1) % n)}>
          ›
        </button>
      </div>
    </div>
  );
}

/** A row of colours to tap. */
function Swatches({ part, value, onChange }: { part: LookPart; value: number; onChange: (v: number) => void }) {
  const { label, list } = LOOK_PARTS[part];
  const colours = list as readonly ColourChoice[];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] text-ink-dim">{label}</span>
        <span className="text-[15px] text-ink">{colours[value]?.name}</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {colours.map((c, i) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={i === value}
            aria-label={c.name}
            title={c.name}
            onClick={() => onChange(i)}
            className={`h-7 w-7 border-2 border-black ${i === value ? "outline outline-2 outline-offset-1 outline-join" : ""}`}
            style={{ background: c.hex }}
          />
        ))}
      </div>
    </div>
  );
}

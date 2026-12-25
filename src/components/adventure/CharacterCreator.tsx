"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import {
  CLOTH_COLOURS,
  EXAMPLES,
  EYE_COLOURS,
  FOCUS_NAMES,
  HAIR_COLOURS,
  HAIR_TIPS,
  LOOK_PARTS,
  SHAPE_PARTS,
  SKINS,
  choicesFor,
  firstPicks,
  focusOf,
  isPlainBuild,
  lookKey,
  randomLook,
  randomName,
  variations,
  withBody,
  withBuild,
  type ColourChoice,
  type Focus,
  type Look,
  type LookPart,
  type SavedCharacter,
  type Sex,
} from "@/lib/adventure/looks";
import { figureCrop } from "./hero-art";
import { PersonPicture } from "./PersonPicture";

const COLOURS: Partial<Record<LookPart, ColourChoice[]>> = {
  eyeColour: EYE_COLOURS,
  hairColour: HAIR_COLOURS,
  hairMid: HAIR_TIPS,
  hairTips: HAIR_TIPS,
  topColour: CLOTH_COLOURS,
  accentColour: CLOTH_COLOURS,
  bottomColour: CLOTH_COLOURS,
  shoeColour: CLOTH_COLOURS,
  hatColour: CLOTH_COLOURS,
};

/** The creator's parts, in groups: a slider for each kind of thing, swatches for each colour. */
const GROUPS: { title: string; parts: LookPart[] }[] = [
  { title: "Body shape", parts: ["build", ...SHAPE_PARTS] },
  { title: "Pose & light", parts: ["pose", "angle", "light"] },
  { title: "Face", parts: ["skin", "eyes", "eyeColour", "mouth", "face"] },
  { title: "Hair", parts: ["hair", "hairColour", "hairMid", "hairBand", "hairTips", "facialHair"] },
  { title: "Clothes", parts: ["top", "topColour", "accentColour", "bottom", "bottomColour", "shoes", "shoeColour"] },
  { title: "Extras", parts: ["hat", "hatColour", "glasses", "jewellery"] },
];

/** The groups that change the whole figure. */
const BESIDE = new Set(["Body shape", "Pose & light"]);
/** The part of the full picture people stand in: the same for everyone, so tall looks tall. */
const STANDING = { x: 32, y: 0, w: 336, h: 748 };

const LABEL: Partial<Record<LookPart, string>> = { angle: "Head turn", face: "Cheeks & marks", accentColour: "Trim & pattern colour" };

/** Close-fitting clothes, to see a body's shape in while changing it. */
const FITTED: Record<Sex, Partial<Look>> = {
  f: { top: "f.tank", bottom: "f.runshorts" },
  m: { top: "m.racer", bottom: "m.runshorts" },
};
const WORN = new Set<LookPart>(["top", "topColour", "accentColour", "bottom", "bottomColour"]);

/** Changes best seen close up. */
const CLOSE_UP = new Set<Focus>(["hair", "face", "extras"]);

const EXAMPLE_BY_KEY = new Map(EXAMPLES.map((e, i) => [lookKey(e.look), i]));

/** Below the app's top bar (it stays at the top of the screen as you scroll). */
const UNDER_HEADER: CSSProperties = { top: "calc(3.5rem + env(safe-area-inset-top, 0px) + 14px)" };

/** What's behind the person, to go with their light. */
const BACKDROP: Record<string, string> = {
  day: "from-sky-100 to-emerald-100",
  golden: "from-amber-100 to-orange-200",
  forest: "from-emerald-200 to-lime-100",
  sunset: "from-orange-200 to-fuchsia-200",
  moon: "from-indigo-900 to-slate-500",
  neon: "from-slate-900 to-fuchsia-900",
};
const backdrop = (look: Look) => `bg-gradient-to-b ${BACKDROP[look.light] ?? BACKDROP.day}`;

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Make a character: a woman or a man, started from one of fifty people (step
 * through them, or jump to a random one), then anything changed with the
 * sliders and colours. `onSave` makes it your own look; "My characters" keeps
 * others, with names, to come back to.
 */
export function CharacterCreator({
  start,
  onSave,
  onCancel,
  busy,
  saveLabel,
  cast = [],
  onKeep,
  onLetGo,
}: {
  start: Look | null;
  onSave: (look: Look) => void;
  onCancel?: () => void;
  busy: boolean;
  saveLabel: string;
  /** Characters kept before. */
  cast?: SavedCharacter[];
  onKeep?: (character: SavedCharacter) => Promise<boolean>;
  onLetGo?: (id: string) => void;
}) {
  const [look, setLook] = useState<Look>(() => start ?? EXAMPLES[0].look);
  const [at, setAt] = useState(() => (start ? (EXAMPLE_BY_KEY.get(lookKey(start)) ?? 0) : 0));
  const [name, setName] = useState(() => (start ? "" : EXAMPLES[0].name));
  /** The kept character being changed, if any. */
  const [editing, setEditing] = useState<string | null>(null);
  /** Which picture the preview shows. */
  const [picture, setPicture] = useState<"full" | "portrait">("full");
  /** The preview in close-fitting clothes instead of the character's own. */
  const [fitted, setFitted] = useState(false);
  /** Making the character with sliders, or by picking from five, round after round. */
  const [mode, setMode] = useState<"sliders" | "pick">("sliders");
  const [round, setRound] = useState(0);
  const [focus, setFocus] = useState<Focus>("any");
  /** Which area's turn it is with "Each in turn": the next one after every pick, and after "Five more" too. */
  const [turn, setTurn] = useState(1);
  const [picks, setPicks] = useState<Look[]>([]);
  /** Who the five shown were made from (its key), to start again when the main picture shows someone else. */
  const [pickedFrom, setPickedFrom] = useState("");
  /** Earlier rounds, to go back to: the look then, its round and turn, and the five shown. */
  const [history, setHistory] = useState<{ look: Look; round: number; turn: number; picks: Look[] }[]>([]);
  const example = EXAMPLE_BY_KEY.get(lookKey(look));
  const body = look.body as Sex;

  /** Round one of picking, from the person in the main picture. */
  const pickFrom = (l: Look) => {
    setRound(1);
    setTurn(1);
    setHistory([]);
    setPicks(variations(l, 1, focusOf(focus, 1)));
    setPickedFrom(lookKey(l));
  };
  /** Someone else in the main picture: the five to pick from follow. */
  const show = (l: Look) => {
    setLook(l);
    if (mode === "pick") pickFrom(l);
  };
  const goTo = (i: number) => {
    const n = (i + EXAMPLES.length) % EXAMPLES.length;
    setAt(n);
    show(EXAMPLES[n].look);
    setName(EXAMPLES[n].name);
    setEditing(null);
  };
  const randomExample = () => {
    let n = at;
    while (n === at) n = Math.floor(Math.random() * EXAMPLES.length);
    goTo(n);
  };
  const set = (part: LookPart, id: string) => {
    // (a build brings its own five shapes, each of which can then be changed)
    setLook((l) => (part === "build" ? withBuild(l, id) : { ...l, [part]: id }));
    if (WORN.has(part)) setFitted(false);
  };
  const mixShapes = () =>
    setLook((l) => {
      const mixed = { ...l };
      for (const part of SHAPE_PARTS) {
        const list = choicesFor(part, body);
        mixed[part] = list[Math.floor(Math.random() * list.length)].id;
      }
      return mixed;
    });
  /** Five people unlike the one in the main picture, to start from someone new. */
  const newPeople = () => {
    setHistory((h) => (round === 0 ? h : [...h, { look, round, turn, picks }]));
    setRound(0);
    setTurn(0);
    setPicks(firstPicks(body));
  };
  /** Five more like the person in the main picture. Taking turns, they change the next area rather than the same one again. */
  const fiveMore = () => {
    if (round === 0) return setPicks(firstPicks(body));
    const next = focus === "any" ? turn + 1 : turn;
    setTurn(next);
    setPicks(variations(look, round, focusOf(focus, next)));
  };
  const choose = (picked: Look) => {
    const next = round + 1;
    setHistory((h) => [...h, { look, round, turn, picks }]);
    setLook(picked);
    setRound(next);
    setTurn(turn + 1);
    setPicks(variations(picked, next, focusOf(focus, turn + 1)));
    setPickedFrom(lookKey(picked));
    setEditing(null);
  };
  const back = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setLook(prev.look);
    setRound(prev.round);
    setTurn(prev.turn);
    setPicks(prev.picks);
    setPickedFrom(lookKey(prev.look));
  };
  const switchBody = (b: Sex) => {
    if (b === body) return;
    show(withBody(look, b));
    setName(randomName(b));
  };
  /** The picture the five are shown as, and the part of it with people in it. */
  const pickView = round === 0 ? picture : CLOSE_UP.has(focusOf(focus, turn)) ? "portrait" : "full";
  const pickCrop = useMemo(() => (mode === "pick" && pickView === "full" ? figureCrop(picks) : undefined), [mode, pickView, picks]);
  /** The preview, and the part of it with the person in it. */
  const shown = fitted && mode === "sliders" ? ({ ...look, ...FITTED[body] } as Look) : look;
  const editingChar = cast.find((c) => c.id === editing);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Body">
        {(["f", "m"] as const).map((b) => (
          <button
            key={b}
            type="button"
            role="radio"
            aria-checked={body === b}
            onClick={() => switchBody(b)}
            className={`btn tile ${body === b ? "tile-join" : ""}`}
          >
            {b === "f" ? "♀ Woman" : "♂ Man"}
          </button>
        ))}
        <span className="text-[15px] text-ink-faint">Each shows its own hair, clothes and faces.</span>
      </div>

      <div className={`grid gap-4 ${mode === "pick" ? "sm:grid-cols-[12.5rem_1fr]" : "sm:grid-cols-[18rem_1fr]"}`}>
        <div className="flex flex-col items-center gap-2 self-start sm:sticky" style={UNDER_HEADER}>
          <div className={`slot flex w-full justify-center overflow-hidden pt-1 ${backdrop(look)}`}>
            <PersonPicture look={shown} view={picture} size={mode === "pick" ? 190 : picture === "full" ? 200 : 273} title={name || "Your character"} />
          </div>
          <div className="flex w-full gap-1" role="radiogroup" aria-label="Picture">
            {(["full", "portrait"] as const).map((v) => (
              <button key={v} type="button" role="radio" aria-checked={picture === v} onClick={() => setPicture(v)} className={`btn btn-sm tile flex-1 ${picture === v ? "tile-join" : ""}`}>
                {v === "full" ? "Full body" : "Portrait"}
              </button>
            ))}
          </div>
          <div className="text-center" aria-live="polite">
            <div className="font-display text-[11px] text-ink">{example !== undefined ? EXAMPLES[example].name : editingChar ? editingChar.name : "Your own look"}</div>
            <div className="text-[15px] text-ink-faint">{example !== undefined ? `Example ${example + 1} of ${EXAMPLES.length}` : editingChar ? "One of your characters" : `Started from ${EXAMPLES[at].name}`}</div>
          </div>
          <div className="flex w-full items-center gap-2">
            <Button size="sm" icon="left" aria-label="Previous example" onClick={() => goTo(at - 1)} />
            <Button size="sm" className="flex-1" onClick={randomExample}>
              🎲 Random person
            </Button>
            <Button size="sm" icon="right" aria-label="Next example" onClick={() => goTo(at + 1)} />
          </div>
          <Button size="sm" className="w-full" onClick={() => show(randomLook(body))}>
            ✨ Surprise me
          </Button>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="How to make it">
            {(["sliders", "pick"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="radio"
                aria-checked={mode === m}
                onClick={() => {
                  setMode(m);
                  if (m === "pick" && pickedFrom !== lookKey(look)) pickFrom(look);
                }}
                className={`btn btn-sm tile ${mode === m ? "tile-join" : ""}`}
              >
                {m === "sliders" ? "🎛️ Sliders" : "🧬 Pick from 5"}
              </button>
            ))}
          </div>

          {mode === "pick" && (
            <section aria-label="Pick from five" className="space-y-3">
              <p className="text-ink-dim" aria-live="polite">
                {round === 0
                  ? "Five new people. Tap your favourite, and the next five will be like them."
                  : round === 1
                    ? `The person in the main picture, with changes to their ${FOCUS_NAMES[focusOf(focus, turn)].toLowerCase()}. Tap your favourite.`
                    : `Round ${round}: changes to their ${FOCUS_NAMES[focusOf(focus, turn)].toLowerCase()}. Tap your favourite.`}
              </p>
              <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-3" aria-label="Five to pick from, or five more">
                {picks.map((pick, i) => (
                  <li key={lookKey(pick)}>
                    <button
                      type="button"
                      onClick={() => choose(pick)}
                      aria-label={`Pick number ${i + 1}`}
                      className={`slot flex h-full w-full items-end justify-center p-1.5 hover:outline hover:outline-2 hover:outline-join ${backdrop(pick)}`}
                    >
                      <PersonPicture look={pick} view={pickView} size={170} fluid crop={pickCrop} />
                    </button>
                  </li>
                ))}
                {/* the sixth place */}
                <li>
                  <button
                    type="button"
                    onClick={fiveMore}
                    className="slot flex h-full min-h-28 w-full flex-col items-center justify-center gap-2 p-2 text-ink hover:outline hover:outline-2 hover:outline-join"
                  >
                    <span className="text-[28px]" aria-hidden="true">
                      🔄
                    </span>
                    Five more
                    {round > 0 && focus === "any" && <span className="text-[14px] text-ink-faint">Next: {FOCUS_NAMES[focusOf(focus, turn + 1)].toLowerCase()}</span>}
                  </button>
                </li>
              </ul>
              {round > 0 && (
                <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label="What to change next">
                  <span className="mr-1 text-[15px] text-ink-faint">Change:</span>
                  {(["any", "hair", "face", "body", "clothes", "extras"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      role="radio"
                      aria-checked={focus === f}
                      onClick={() => {
                        setFocus(f);
                        setPicks(variations(look, round, focusOf(f, turn)));
                      }}
                      className={`btn btn-sm tile ${focus === f ? "tile-join" : ""}`}
                    >
                      {f === "any" ? "Each in turn" : f === "extras" ? "Extras" : f === "body" ? "Body" : FOCUS_NAMES[f]}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {history.length > 0 && (
                  <Button size="sm" icon="left" onClick={back}>
                    Back
                  </Button>
                )}
                <Button size="sm" onClick={newPeople}>
                  🎲 Five new people
                </Button>
                {round > 0 && (
                  <Button size="sm" onClick={() => setMode("sliders")}>
                    🎛️ Fine-tune with sliders
                  </Button>
                )}
              </div>
            </section>
          )}

          {mode === "sliders" && GROUPS.map((g) => (
            <section key={g.title} aria-label={g.title} className={BESIDE.has(g.title) ? "grid grid-cols-[1fr_7.25rem] gap-x-3 sm:block" : ""}>
              <div className="min-w-0 space-y-2.5">
              <h3 className="font-display text-[10px] text-ink">{g.title}</h3>
              {g.title === "Body shape" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" aria-pressed={fitted} onClick={() => setFitted((f) => !f)} className={`btn btn-sm tile ${fitted ? "tile-join" : ""}`}>
                    🎽 Fitted clothes
                  </button>
                  <Button size="sm" onClick={mixShapes}>
                    🎲 Mix shapes
                  </Button>
                  {!isPlainBuild(look) && (
                    <Button size="sm" onClick={() => setLook((l) => withBuild(l, l.build))}>
                      Reset to build
                    </Button>
                  )}
                </div>
              )}
              {g.parts
                .filter((part) => !(part === "facialHair" && body === "f") && !(part === "hairBand" && look.hairMid === "none"))
                .map((part) =>
                  COLOURS[part] ? (
                    <Swatches key={part} part={part} colours={COLOURS[part]!} value={look[part]} onChange={(id) => set(part, id)} />
                  ) : (
                    <Slider key={`${part}-${body}`} part={part} body={body} value={look[part]} onChange={(id) => set(part, id)} />
                  ),
                )}
              </div>
              {/* on a phone the big picture has scrolled away by now: the whole figure, next to the sliders that change it */}
              {BESIDE.has(g.title) && (
                <div className="sm:hidden">
                  <div className={`slot sticky flex justify-center overflow-hidden ${backdrop(look)}`} style={UNDER_HEADER}>
                    <PersonPicture look={shown} size={104} fluid crop={STANDING} />
                  </div>
                </div>
              )}
            </section>
          ))}

          {onKeep && (
            <section aria-label="My characters" className="slot space-y-3 px-3 py-3">
              <h3 className="font-display text-[10px] text-ink">My characters</h3>
              <p className="text-[15px] text-ink-dim">Keep other characters you make here, with a name, to come back to.</p>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value.slice(0, 30))}
                  placeholder="Name"
                  aria-label="Character's name"
                  className="field min-w-0 flex-1"
                />
                <Button size="sm" onClick={() => setName(randomName(body))} aria-label="A random name">
                  🎲 Name
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {editingChar && (
                  <Button
                    size="sm"
                    variant="join"
                    icon="check"
                    busy={busy}
                    onClick={() => void onKeep({ id: editingChar.id, name: name.trim() || editingChar.name, look })}
                  >
                    Save {name.trim() || editingChar.name}
                  </Button>
                )}
                <Button
                  size="sm"
                  icon="plus"
                  busy={busy}
                  onClick={async () => {
                    const id = newId();
                    if (await onKeep({ id, name: name.trim() || randomName(body), look })) setEditing(id);
                  }}
                >
                  Keep as a new character
                </Button>
              </div>
              {cast.length > 0 && (
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Kept characters">
                  {cast.map((c) => (
                    <li key={c.id} className={`relative ${editing === c.id ? "outline outline-2 outline-join" : ""}`}>
                      <button
                        type="button"
                        onClick={() => {
                          show(c.look);
                          setName(c.name);
                          setEditing(c.id);
                        }}
                        className="slot flex w-full flex-col items-center gap-1 px-1 py-2 hover:bg-panel-3"
                        aria-label={`Change ${c.name}`}
                      >
                        <PersonPicture look={c.look} view="portrait" size={56} />
                        <span className="w-full truncate text-center text-[14px] text-ink">{c.name}</span>
                      </button>
                      {onLetGo && (
                        <button
                          type="button"
                          onClick={() => {
                            onLetGo(c.id);
                            if (editing === c.id) setEditing(null);
                          }}
                          className="absolute right-0.5 top-0.5 px-1 text-[14px] text-ink-faint hover:text-ink"
                          aria-label={`Let ${c.name} go`}
                        >
                          ✕
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-end gap-2 border-2 border-black bg-panel px-3 py-2 shadow-[0_3px_0_#0003]">
        {/* on a phone the big picture scrolls away: this one stays in sight while you change things */}
        <span className="mr-auto flex items-center gap-2 sm:hidden">
          <PersonPicture look={shown} view="portrait" size={48} />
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

/** One kind of thing (for the body): its name and the choice, a slider, and arrows to step. */
function Slider({ part, body, value, onChange }: { part: LookPart; body: Sex; value: string; onChange: (id: string) => void }) {
  const list = useMemo(() => choicesFor(part, body), [part, body]);
  const label = LABEL[part] ?? LOOK_PARTS[part].label;
  const n = list.length;
  const i = Math.max(0, list.findIndex((c) => c.id === value));
  // the skin slider shows the tones along its track
  const track = part === "skin" ? ({ "--track": `linear-gradient(to right, ${SKINS.map((s) => s.hex).join(", ")})` } as CSSProperties) : undefined;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] text-ink-dim">
          {label} <span className="text-ink-faint">({n})</span>
        </span>
        <span className="text-[15px] text-ink">{list[i]?.name}</span>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" className="look-step" aria-label={`Previous ${label.toLowerCase()}`} onClick={() => onChange(list[(i - 1 + n) % n].id)}>
          ‹
        </button>
        <input
          type="range"
          className="look-range"
          style={track}
          min={0}
          max={n - 1}
          step={1}
          value={i}
          aria-label={label}
          aria-valuetext={list[i]?.name}
          onChange={(e) => onChange(list[Number(e.target.value)].id)}
        />
        <button type="button" className="look-step" aria-label={`Next ${label.toLowerCase()}`} onClick={() => onChange(list[(i + 1) % n].id)}>
          ›
        </button>
      </div>
    </div>
  );
}

/** A row of colours to tap. */
function Swatches({ part, colours, value, onChange }: { part: LookPart; colours: ColourChoice[]; value: string; onChange: (id: string) => void }) {
  const label = LABEL[part] ?? LOOK_PARTS[part].label;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] text-ink-dim">{label}</span>
        <span className="text-[15px] text-ink">{colours.find((c) => c.id === value)?.name}</span>
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {colours.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={c.id === value}
            aria-label={c.name}
            title={c.name}
            onClick={() => onChange(c.id)}
            className={`h-7 w-7 border-2 border-black ${c.id === value ? "outline outline-2 outline-offset-1 outline-join" : ""}`}
            style={{ background: c.hex || "linear-gradient(135deg, #fff 46%, #d9484f 46% 54%, #fff 54%)" }}
          />
        ))}
      </div>
    </div>
  );
}

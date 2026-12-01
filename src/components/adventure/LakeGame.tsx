"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PixelArt } from "@/components/mara/PixelArt";
import { sprite, type Sprite } from "@/components/mara/sprites";
import { ENCOUNTERS, FISH, LAKE_LIVES, MAX_ENERGY, THINGS, createLake, decide, swimOn, type Choice, type FishId, type Lake, type ThingId } from "@/lib/adventure/lake";

/**
 * A pixel fish facing right: an oval body with a fanned tail, darker on top,
 * paler underneath, an eye, and its markings.
 */
function fishSprite(w: number, h: number, mark: "none" | "band" | "spots" | "ear" | "tadpole" = "none"): Sprite {
  const tail = mark === "tadpole" ? 4 : Math.max(3, Math.round(w * 0.22));
  const cx = (tail + w - 1) / 2;
  const rx = (w - 1 - tail) / 2 + 0.5;
  const cy = (h - 1) / 2;
  const ry = h / 2;
  const inBody = (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  const inTail = (x: number, y: number) => x <= tail && x >= 0 && Math.abs(y - cy) <= (mark === "tadpole" ? 0.6 : ((tail - x) / tail) * (h / 2) + 0.4);
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && (inBody(x, y) || inTail(x, y));
  const eyeX = Math.round(w - 1 - rx * 0.4);
  const eyeY = Math.round(cy - ry * 0.3);
  const rows: string[] = [];
  for (let y = 0; y < h; y++) {
    let row = "";
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) row += ".";
      else if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) row += "k";
      else if (x === eyeX && y === eyeY) row += "e";
      else if (mark === "band" && Math.abs(y - cy) < 0.6 && x > tail) row += "x";
      else if (mark === "spots" && y !== Math.round(cy) && (x * 3 + y * 5) % 7 === 0 && x > tail) row += "w";
      else if (mark === "ear" && x === eyeX - 2 && y === Math.round(cy)) row += "x";
      else if (mark === "ear" && x > tail && x % 3 === 0 && y < cy) row += "x";
      else row += y < cy ? "b" : "s";
    }
    rows.push(row);
  }
  return sprite(rows);
}

const SPRITES: Partial<Record<FishId | ThingId, { art: Sprite; palette: Record<string, string>; px: number }>> = {
  minnow: { art: fishSprite(14, 5), palette: { k: "#2a3a4a", b: "#8a98a8", s: "#dfe6ec", e: "#111", x: "#556", w: "#fff" }, px: 3 },
  bluegill: { art: fishSprite(14, 10, "ear"), palette: { k: "#1f2f3a", b: "#4a7a8a", s: "#f0a84a", e: "#111", x: "#2a4a5a", w: "#fff" }, px: 3 },
  bass: { art: fishSprite(20, 9, "band"), palette: { k: "#1f2a18", b: "#5a7a3a", s: "#e8e0b0", e: "#111", x: "#2f3f20", w: "#fff" }, px: 3 },
  pike: { art: fishSprite(28, 7, "spots"), palette: { k: "#1a2a14", b: "#4a6a32", s: "#d8d8a0", e: "#111", x: "#223", w: "#e8f0b0" }, px: 3 },
  tadpole: { art: fishSprite(9, 4, "tadpole"), palette: { k: "#111", b: "#2b2b2b", s: "#4a4a4a", e: "#ddd", x: "#111", w: "#fff" }, px: 3 },
};

const CHOICES: { id: Choice; label: string; emoji: string; key: string }[] = [
  { id: "eat", label: "Eat it", emoji: "🍽️", key: "1" },
  { id: "flee", label: "Flee", emoji: "💨", key: "2" },
  { id: "ignore", label: "Ignore it", emoji: "👀", key: "3" },
];

/** Something in the lake: a pixel fish (turned to face you) or its picture. */
function Visitor({ id }: { id: ThingId }) {
  const s = SPRITES[id];
  if (s) {
    return (
      <span className="block -scale-x-100">
        <PixelArt art={s.art} palette={s.palette} size={s.art.width * s.px} />
      </span>
    );
  }
  return <span className="block text-[44px] leading-none">{THINGS[id].emoji}</span>;
}

/**
 * Lake Life on screen: choose your fish, then for each thing that comes by,
 * eat it, flee or ignore it, and read why that was right (or wasn't).
 */
export function LakeGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const [lake, setLake] = useState<Lake | null>(null);

  const choose = (choice: Choice) =>
    setLake((l) => {
      if (!l) return l;
      const next = decide(l, choice);
      if (next.over && !l.over) onDone(next.score);
      return next;
    });
  const onward = () =>
    setLake((l) => {
      if (!l) return l;
      const next = swimOn(l, Math.random);
      if (next.over && !l.over) onDone(next.score);
      return next;
    });

  useEffect(() => {
    if (!lake || lake.over) return;
    const onKey = (e: KeyboardEvent) => {
      if (!lake.last) {
        const c = CHOICES.find((x) => x.key === e.key || x.id[0] === e.key.toLowerCase());
        if (c) {
          e.preventDefault();
          choose(c.id);
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onward();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="dark" icon="left" onClick={onBack}>
        Training
      </Button>
      {lake && (
        <span className="ml-auto flex flex-wrap items-center gap-3 text-ink">
          <span>
            {Math.min(lake.at + 1, ENCOUNTERS)} of {ENCOUNTERS}
          </span>
          <span>Score {lake.score}</span>
          <span aria-label={`${lake.lives} lives`}>{"❤️".repeat(Math.max(0, lake.lives)) + "🖤".repeat(Math.max(0, LAKE_LIVES - lake.lives))}</span>
          <span className="flex items-center gap-1 text-[15px]" aria-label={`Energy ${lake.energy} of ${MAX_ENERGY}`}>
            ⚡
            <span className="relative h-3 w-20 border-2 border-black bg-panel-2">
              <span className={`absolute inset-y-0 left-0 ${lake.energy <= 2 ? "bg-[#e0584a]" : "bg-join"}`} style={{ width: `${(lake.energy / MAX_ENERGY) * 100}%` }} />
            </span>
          </span>
        </span>
      )}
    </div>
  );

  if (!lake) {
    return (
      <div className="space-y-3">
        {header}
        <p className="text-ink-dim">
          Be a fish in the lake. Things swim, drift and swoop by: eat what&apos;s food for you, flee from what hunts you, and ignore the rest (watch out for worms on hooks!). Food keeps your energy up. Each answer
          explains who eats whom. Survive {ENCOUNTERS} encounters for a bonus.
        </p>
        <div className="label">Choose your fish</div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(FISH) as FishId[]).map((id) => {
            const s = SPRITES[id]!;
            return (
              <li key={id}>
                <button type="button" onClick={() => setLake(createLake(id, Math.random))} className="slot flex h-full w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3">
                  <span className="flex w-24 shrink-0 justify-center">
                    <PixelArt art={s.art} palette={s.palette} size={Math.min(88, s.art.width * 3)} />
                  </span>
                  <span className="min-w-0">
                    <span className="block capitalize text-ink">{FISH[id].name}</span>
                    <span className="block text-[15px] text-ink-dim">{FISH[id].blurb}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const thing = THINGS[lake.thing];
  const me = SPRITES[lake.fish]!;
  const outcome = lake.last;
  const top = thing.zone === "top" ? "14%" : thing.zone === "mid" ? "42%" : "68%";
  return (
    <div className="space-y-3">
      {header}
      <div className="relative mx-auto h-64 w-full max-w-[620px] overflow-hidden border-4 border-black" style={{ background: "linear-gradient(#bfe6ff 0 9%, #6fb8e6 9% 12%, #4a96cc 12%, #2a6a9a 70%, #1f4f74)" }} aria-label="The lake">
        {/* The lake bed: sand, stones and weeds. */}
        <div className="absolute inset-x-0 bottom-0 h-[16%] bg-[#c8b27a]" />
        <div className="absolute inset-x-0 bottom-[16%] h-1 bg-[#a8925a]" />
        {[6, 18, 31, 47, 63, 78, 91].map((x, i) => (
          <span key={x} className="absolute bottom-[10%] w-1.5 bg-[#3f7a32]" style={{ left: `${x}%`, height: `${22 + (i % 3) * 14}%` }} />
        ))}
        {[12, 55, 84].map((x) => (
          <span key={x} className="absolute bottom-[4%] h-3 w-5 rounded-full bg-[#86827a]" style={{ left: `${x}%` }} />
        ))}
        {/* You. */}
        <div className={`absolute left-[8%] top-[44%] ${outcome?.choice === "flee" && outcome.right ? "lake-flee" : "visitor-bob"} ${outcome?.lost ? "opacity-50" : ""}`}>
          <PixelArt art={me.art} palette={me.palette} size={me.art.width * me.px} />
          <span className="mt-1 block text-center font-display text-[8px] text-white">You</span>
        </div>
        {/* What's come by. */}
        <div
          key={lake.at}
          className={`absolute right-[14%] flex flex-col items-center ${outcome ? (outcome.choice === "eat" && outcome.right ? "lake-eaten" : outcome.choice === "ignore" || (outcome.choice === "flee" && outcome.right) ? "lake-pass" : "") : "lake-in"}`}
          style={{ top }}
        >
          <Visitor id={lake.thing} />
          <span className="mt-1 bg-black/50 px-1 text-[14px] text-white">{thing.short}</span>
        </div>
        {lake.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-4 text-center text-white">
            <p className="font-display text-[12px]">{lake.survived ? "You made it!" : "The end of the line"}</p>
            <p>Score {lake.score}</p>
            <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <div className="flex gap-2">
              <Button variant="join" onClick={() => setLake(createLake(lake.fish, Math.random))}>
                Again as a {FISH[lake.fish].name}
              </Button>
              <Button variant="dark" onClick={() => setLake(null)}>
                Another fish
              </Button>
            </div>
          </div>
        )}
      </div>
      {!lake.over &&
        (outcome ? (
          <div className={`slot space-y-2 px-3 py-2 ${outcome.right ? "" : "border-[#e0584a]"}`} aria-live="polite">
            <p className={`font-display text-[11px] ${outcome.right ? "text-join-lo" : "text-[#c0392b]"}`}>{outcome.right ? "✓ Good call" : outcome.lost ? "✗ Ouch" : "✗ Not quite"}</p>
            <p className="text-[17px] text-ink">{outcome.text}</p>
            <Button variant="join" icon="right" onClick={onward}>
              Swim on
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-center text-ink">
              {thing.name[0].toUpperCase() + thing.name.slice(1)} comes by. What does a {FISH[lake.fish].name} do?
            </p>
            <div className="grid grid-cols-3 gap-2">
              {CHOICES.map((c) => (
                <Button key={c.id} variant={c.id === "flee" ? "dark" : "join"} onClick={() => choose(c.id)}>
                  <span aria-hidden="true">{c.emoji}</span> {c.label}
                </Button>
              ))}
            </div>
            <p className="text-center text-[14px] text-ink-faint">Keys: 1 eat, 2 flee, 3 ignore; Enter to swim on.</p>
          </div>
        ))}
    </div>
  );
}

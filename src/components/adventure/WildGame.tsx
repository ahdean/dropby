"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { PixelArt } from "@/components/mara/PixelArt";
import { sprite, type Sprite } from "@/components/mara/sprites";
import { ENCOUNTERS, HABITATS, MAX_ENERGY, WILD_LIVES, animalOf, createWild, decide, moveOn, type Choice, type HabitatId, type Wild } from "@/lib/adventure/wild";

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

/** The lake's fish (and tadpoles) as pixel fish; everything else is its picture. */
const SPRITES: Partial<Record<string, { art: Sprite; palette: Record<string, string>; px: number }>> = {
  minnow: { art: fishSprite(14, 5), palette: { k: "#2a3a4a", b: "#8a98a8", s: "#dfe6ec", e: "#111", x: "#556", w: "#fff" }, px: 3 },
  bluegill: { art: fishSprite(14, 10, "ear"), palette: { k: "#1f2f3a", b: "#4a7a8a", s: "#f0a84a", e: "#111", x: "#2a4a5a", w: "#fff" }, px: 3 },
  bass: { art: fishSprite(20, 9, "band"), palette: { k: "#1f2a18", b: "#5a7a3a", s: "#e8e0b0", e: "#111", x: "#2f3f20", w: "#fff" }, px: 3 },
  pike: { art: fishSprite(28, 7, "spots"), palette: { k: "#1a2a14", b: "#4a6a32", s: "#d8d8a0", e: "#111", x: "#223", w: "#e8f0b0" }, px: 3 },
  tadpole: { art: fishSprite(9, 4, "tadpole"), palette: { k: "#111", b: "#2b2b2b", s: "#4a4a4a", e: "#ddd", x: "#111", w: "#fff" }, px: 3 },
};

const CHOICES: { id: Choice; label: string; emoji: string; key: string }[] = [
  { id: "eat", label: "Eat it", emoji: "🍽️", key: "1" },
  { id: "flee", label: "Flee / hide", emoji: "💨", key: "2" },
  { id: "ignore", label: "Ignore it", emoji: "👀", key: "3" },
];

/** Something that's come by: a pixel fish in the lake (turned to face you), or its picture. */
function Visitor({ habitat, id }: { habitat: HabitatId; id: string }) {
  const s = habitat === "lake" ? SPRITES[id] : undefined;
  if (s) {
    return (
      <span className="block -scale-x-100">
        <PixelArt art={s.art} palette={s.palette} size={s.art.width * s.px} />
      </span>
    );
  }
  return <span className="block text-[44px] leading-none">{HABITATS[habitat].things[id].emoji}</span>;
}

/** You: a pixel fish in the lake, your picture anywhere else (facing the visitor). */
function Me({ habitat, animal }: { habitat: HabitatId; animal: string }) {
  const s = habitat === "lake" ? SPRITES[animal] : undefined;
  if (s) return <PixelArt art={s.art} palette={s.palette} size={s.art.width * s.px} />;
  return <span className="block -scale-x-100 text-[48px] leading-none">{animalOf({ habitat, animal }).emoji}</span>;
}

/**
 * Wild Life on screen: choose a habitat and an animal, then for each thing
 * that comes by, eat it, flee (or hide) or ignore it, and read why that was
 * right (or wasn't).
 */
export function WildGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const [wild, setWild] = useState<Wild | null>(null);
  const [habitat, setHabitat] = useState<HabitatId | null>(null);

  const choose = (choice: Choice) =>
    setWild((w) => {
      if (!w) return w;
      const next = decide(w, choice);
      if (next.over && !w.over) onDone(next.score);
      return next;
    });
  const onward = () =>
    setWild((w) => {
      if (!w) return w;
      const next = moveOn(w, Math.random);
      if (next.over && !w.over) onDone(next.score);
      return next;
    });

  useEffect(() => {
    if (!wild || wild.over) return;
    const onKey = (e: KeyboardEvent) => {
      if (!wild.last) {
        const c = CHOICES.find((x) => x.key === e.key);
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
      <Button size="sm" variant="dark" icon="left" onClick={wild ? () => setWild(null) : habitat ? () => setHabitat(null) : onBack}>
        {wild ? "Animals" : habitat ? "Habitats" : "Training"}
      </Button>
      {wild && (
        <span className="ml-auto flex flex-wrap items-center gap-3 text-ink">
          <span>
            {HABITATS[wild.habitat].emoji} {Math.min(wild.at + 1, ENCOUNTERS)} of {ENCOUNTERS}
          </span>
          <span>Score {wild.score}</span>
          <span aria-label={`${wild.lives} lives`}>{"❤️".repeat(Math.max(0, wild.lives)) + "🖤".repeat(Math.max(0, WILD_LIVES - wild.lives))}</span>
          <span className="flex items-center gap-1 text-[15px]" aria-label={`Energy ${wild.energy} of ${MAX_ENERGY}`}>
            ⚡
            <span className="relative h-3 w-20 border-2 border-black bg-panel-2">
              <span className={`absolute inset-y-0 left-0 ${wild.energy <= 2 ? "bg-[#e0584a]" : "bg-join"}`} style={{ width: `${(wild.energy / MAX_ENERGY) * 100}%` }} />
            </span>
          </span>
        </span>
      )}
    </div>
  );

  if (!habitat) {
    return (
      <div className="space-y-3">
        {header}
        <p className="text-ink-dim">
          Be an animal in its habitat (or, in round 2, a whole group, an unlikely visitor or a creature of legend). Things come by one at a time: eat what&apos;s food for you, flee (or hide) from what hunts you, and ignore the rest; watch out for poison and traps. Every answer
          explains who eats whom. Survive {ENCOUNTERS} encounters for a bonus.
        </p>
        {[1, 2].map((round) => (
          <section key={round} aria-label={`Round ${round}`} className="space-y-2">
            <div className="label">{round === 1 ? "Round 1: real habitats" : "Round 2: wilder (groups, unlikely rivals, prehistory and myth)"}</div>
            {round === 2 && (
              <p className="text-[15px] text-ink-dim">Play a whole school, pack or swarm; meet animals from the other side of the world, or from tens of millions of years apart; or step into the old legends.</p>
            )}
            <ul className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(HABITATS) as HabitatId[])
                .filter((id) => (HABITATS[id].round ?? 1) === round)
                .map((id) => {
                const h = HABITATS[id];
                return (
                  <li key={id}>
                    <button type="button" onClick={() => setHabitat(id)} className="slot flex h-full w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3" style={{ backgroundImage: `linear-gradient(90deg, ${h.colors[1]}55, transparent 60%)` }}>
                      <span className="text-[34px]" aria-hidden="true">
                        {h.emoji}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-ink">{h.name}</span>
                        <span className="block text-[15px] text-ink-dim">{h.blurb}</span>
                        <span className="block text-[14px] text-ink-faint">{h.animals.map((a) => a.emoji).join(" ")}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  if (!wild) {
    const h = HABITATS[habitat];
    return (
      <div className="space-y-3">
        {header}
        <div className="label">
          {h.emoji} {h.name}: choose your animal
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {h.animals.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setWild(createWild(habitat, a.id, Math.random))} className="slot flex h-full w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3">
                <span className="flex w-20 shrink-0 justify-center">
                  <Me habitat={habitat} animal={a.id} />
                </span>
                <span className="min-w-0">
                  <span className="block capitalize text-ink">{a.name}</span>
                  <span className="block text-[15px] text-ink-dim">{a.blurb}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const h = HABITATS[wild.habitat];
  const thing = h.things[wild.thing];
  const me = animalOf(wild);
  const outcome = wild.last;
  const top = thing.zone === "top" ? "12%" : thing.zone === "mid" ? "40%" : "64%";
  return (
    <div className="space-y-3">
      {header}
      <div className="relative mx-auto h-64 w-full max-w-[620px] overflow-hidden border-4 border-black" style={{ background: `linear-gradient(${h.colors[0]} 0 30%, ${h.colors[1]} 30% 78%, ${h.colors[2]} 78%)` }} aria-label={h.name}>
        {/* The habitat's backdrop. */}
        {h.scenery.map((x, i) => (
          <span key={i} className="absolute text-[34px] opacity-70" style={{ left: `${6 + i * (88 / h.scenery.length)}%`, top: i % 2 ? "8%" : "62%" }} aria-hidden="true">
            {x}
          </span>
        ))}
        {/* You. */}
        <div className={`absolute left-[8%] top-[40%] ${outcome?.choice === "flee" && outcome.right ? "lake-flee" : "visitor-bob"} ${outcome?.lost ? "opacity-50" : ""}`}>
          <Me habitat={wild.habitat} animal={wild.animal} />
          <span className="mt-1 block text-center font-display text-[8px] text-white [text-shadow:1px_1px_0_#000]">You</span>
        </div>
        {/* What's come by. */}
        <div
          key={wild.at}
          className={`absolute right-[14%] flex flex-col items-center ${outcome ? (outcome.choice === "eat" && outcome.right ? "lake-eaten" : outcome.choice === "ignore" || (outcome.choice === "flee" && outcome.right) ? "lake-pass" : "") : "lake-in"}`}
          style={{ top }}
        >
          <Visitor habitat={wild.habitat} id={wild.thing} />
          <span className="mt-1 bg-black/55 px-1 text-[14px] text-white">{thing.short}</span>
        </div>
        {wild.over && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-4 text-center text-white">
            <p className="font-display text-[12px]">{wild.survived ? "You made it!" : "The end of the line"}</p>
            <p>Score {wild.score}</p>
            <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="join" onClick={() => setWild(createWild(wild.habitat, wild.animal, Math.random))}>
                Again as a {me.name}
              </Button>
              <Button variant="dark" onClick={() => setWild(null)}>
                Another animal
              </Button>
            </div>
          </div>
        )}
      </div>
      {!wild.over &&
        (outcome ? (
          <div className="slot space-y-2 px-3 py-2" aria-live="polite">
            <p className={`font-display text-[11px] ${outcome.right ? "text-join-lo" : "text-[#c0392b]"}`}>{outcome.right ? "✓ Good call" : outcome.lost ? "✗ Ouch" : "✗ Not quite"}</p>
            <p className="text-[17px] text-ink">{outcome.text}</p>
            <Button variant="join" icon="right" onClick={onward}>
              Carry on
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <p className="text-center text-ink">
              {thing.name[0].toUpperCase() + thing.name.slice(1)} comes by. What does a {me.name} do?
            </p>
            <div className="grid grid-cols-3 gap-2">
              {CHOICES.map((c) => (
                <Button key={c.id} variant={c.id === "flee" ? "dark" : "join"} onClick={() => choose(c.id)}>
                  <span aria-hidden="true">{c.emoji}</span> {c.label}
                </Button>
              ))}
            </div>
            <p className="text-center text-[14px] text-ink-faint">Keys: 1 eat, 2 flee or hide, 3 ignore; Enter to carry on.</p>
          </div>
        ))}
    </div>
  );
}

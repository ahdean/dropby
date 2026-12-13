"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ENCOUNTERS, HABITATS, MAX_ENERGY, WILD_LIVES, animalOf, createWild, decide, isGroup, moveOn, type Choice, type HabitatId, type Wild } from "@/lib/adventure/wild";
import { PixelEmoji } from "./PixelEmoji";
import { critterOf } from "./wild-critters";
import { WildScene } from "./WildScene";

const CHOICES: { id: Choice; label: string; emoji: string; key: string }[] = [
  { id: "eat", label: "Eat it", emoji: "🍽️", key: "1" },
  { id: "flee", label: "Flee / hide", emoji: "💨", key: "2" },
  { id: "ignore", label: "Ignore it", emoji: "👀", key: "3" },
];

const WATERY = new Set<HabitatId>(["lake", "reef"]);

/**
 * A creature in pixel art: the whole animal drawn for Wild Life where there
 * is a drawing (wild-critters.ts), otherwise its emoji redrawn as pixels; on
 * a shadow if it's on the ground. A group (a pack, a school, a swarm) is
 * three of them together.
 */
function Critter({ emoji, critter, flip, group, shadow, big = true }: { emoji: string; critter: string | null; flip: boolean; group: boolean; shadow: boolean; big?: boolean }) {
  const one = big ? 78 : 52;
  if (!group) {
    return (
      <span className="relative block" style={{ width: one, height: one }}>
        {shadow && <span className="absolute bottom-0 left-1/2 h-[8%] w-[62%] -translate-x-1/2 rounded-[50%] bg-black/25" />}
        <PixelEmoji emoji={emoji} critter={critter} size={one} flip={flip} className="relative" />
      </span>
    );
  }
  // Three together: two behind, one in front, each at two pixels a dot.
  const m = big ? 52 : 39;
  const spots: [number, number][] = [
    [0, 0],
    [m * 0.72, m * 0.08],
    [m * 0.36, m * 0.44],
  ];
  return (
    <span className="relative block" style={{ width: m * 1.72, height: m * 1.44 }}>
      {shadow && <span className="absolute bottom-0 left-1/2 h-[9%] w-[78%] -translate-x-1/2 rounded-[50%] bg-black/25" />}
      {spots.map(([x, y], i) => (
        <span key={i} className="absolute" style={{ [flip ? "left" : "right"]: x, top: y }}>
          <PixelEmoji emoji={emoji} critter={critter} size={m} flip={flip} />
        </span>
      ))}
    </span>
  );
}

/** Something that's come by, facing you. */
function Visitor({ habitat, id }: { habitat: HabitatId; id: string }) {
  const thing = HABITATS[habitat].things[id];
  return <Critter emoji={thing.emoji} critter={critterOf(habitat, id)} flip={false} group={isGroup(thing.name)} shadow={!WATERY.has(habitat) && thing.zone !== "top"} />;
}

/** You, facing the visitor. */
function Me({ habitat, animal, big = true }: { habitat: HabitatId; animal: string; big?: boolean }) {
  const a = animalOf({ habitat, animal });
  return <Critter emoji={a.emoji} critter={critterOf(habitat, animal)} flip group={isGroup(a.name)} shadow={!WATERY.has(habitat)} big={big} />;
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
                    <button type="button" onClick={() => setHabitat(id)} className="slot group flex h-full w-full flex-col overflow-hidden text-left hover:bg-panel-3">
                      {/* The place itself, with the animals you can be. */}
                      <span className="relative block h-[92px] w-full shrink-0 overflow-hidden border-b-4 border-black">
                        <WildScene habitat={id} still className="object-[center_70%] transition-transform duration-300 group-hover:scale-105" />
                        <span className="absolute inset-x-0 bottom-1 flex items-end justify-center gap-1" aria-hidden="true">
                          {h.animals.map((a) => (
                            <Me key={a.id} habitat={id} animal={a.id} big={false} />
                          ))}
                        </span>
                      </span>
                      <span className="block px-3 py-2">
                        <span className="block text-ink">
                          {h.emoji} {h.name}
                        </span>
                        <span className="block text-[15px] text-ink-dim">{h.blurb}</span>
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
        <div className="relative h-32 overflow-hidden border-4 border-black">
          <WildScene habitat={habitat} className="object-[center_40%]" />
          <span className="absolute bottom-2 left-2 bg-[#16181d]/85 px-2 py-1 font-display text-[10px] text-white">
            {h.emoji} {h.name}: choose your animal
          </span>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {h.animals.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setWild(createWild(habitat, a.id, Math.random))} className="slot flex h-full w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3">
                <span className="flex w-24 shrink-0 justify-center">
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
  const top = thing.zone === "top" ? "6%" : thing.zone === "mid" ? "34%" : "56%";
  return (
    <div className="space-y-3">
      {header}
      <div className="relative mx-auto h-64 w-full max-w-[620px] overflow-hidden border-4 border-black bg-black" role="img" aria-label={`${h.name}: you, and ${thing.name}`}>
        {/* The habitat, painted in pixels. */}
        <div className="absolute inset-0">
          <WildScene habitat={wild.habitat} />
        </div>
        {/* You. */}
        <div className={`absolute left-[6%] top-[34%] ${outcome?.choice === "flee" && outcome.right ? "lake-flee" : "visitor-bob"} ${outcome?.lost ? "opacity-50" : ""}`}>
          <Me habitat={wild.habitat} animal={wild.animal} />
          <span className="mx-auto mt-1 block w-fit border border-black bg-[#ffd23f] px-1 font-display text-[8px] text-black">You</span>
        </div>
        {/* What's come by. */}
        <div
          key={wild.at}
          className={`absolute right-[8%] flex flex-col items-center ${outcome ? (outcome.choice === "eat" && outcome.right ? "lake-eaten" : outcome.choice === "ignore" || (outcome.choice === "flee" && outcome.right) ? "lake-pass" : "") : "lake-in"}`}
          style={{ top }}
        >
          <Visitor habitat={wild.habitat} id={wild.thing} />
          <span className="mt-1 border border-black bg-[#16181d]/85 px-1.5 text-[14px] text-white">{thing.short}</span>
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

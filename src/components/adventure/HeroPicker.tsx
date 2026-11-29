"use client";

import { useState } from "react";
import { HeroPortrait } from "./HeroPortrait";
import { Button } from "@/components/ui/Button";
import { attribute } from "@/lib/adventure/attributes";
import { HEROES, type HeroId } from "@/lib/adventure/heroes";

/** Choose your hero: eight animals, each with what they're best at. */
export function HeroPicker({ partnerHero, onChoose, busy }: { partnerHero: HeroId | null; onChoose: (id: HeroId) => void; busy: boolean }) {
  const [picked, setPicked] = useState<HeroId | null>(null);
  const chosen = HEROES.find((h) => h.id === picked);
  return (
    <div className="space-y-3">
      <p className="text-ink-dim">
        Choose your hero. What happens in this adventure comes from your hero and your friend&apos;s together, so every pair plays differently.
      </p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Heroes">
        {HEROES.map((h) => (
          <li key={h.id}>
            <button
              type="button"
              aria-pressed={picked === h.id}
              onClick={() => setPicked(h.id)}
              className={`slot flex w-full flex-col items-center gap-1 px-2 py-3 text-center hover:bg-panel-3 ${picked === h.id ? "outline outline-2 outline-join" : ""}`}
            >
              <HeroPortrait id={h.id} size={56} />
              <span className="text-ink">{h.name}</span>
              <span className="text-[15px] text-ink-faint">
                {attribute(h.primary[0]).emoji} {attribute(h.primary[0]).name} · {attribute(h.primary[1]).emoji} {attribute(h.primary[1]).name}
              </span>
              {partnerHero === h.id && <span className="text-[14px] text-locked">Your friend&apos;s hero</span>}
            </button>
          </li>
        ))}
      </ul>
      {chosen && (
        <div className="slot flex flex-wrap items-center gap-3 px-3 py-3">
          <HeroPortrait id={chosen.id} size={64} />
          <div className="min-w-0 flex-1">
            <div className="font-display text-[12px] text-ink">{chosen.name}</div>
            <p className="text-ink-dim">{chosen.blurb}</p>
            <p className="text-[16px] text-ink-faint">
              Best at {attribute(chosen.primary[0]).name} and {attribute(chosen.primary[1]).name}; good at {attribute(chosen.secondary[0]).name} and{" "}
              {attribute(chosen.secondary[1]).name}; a little short on {attribute(chosen.weakness).name}.
            </p>
          </div>
          <Button variant="join" icon="check" busy={busy} onClick={() => onChoose(chosen.id)}>
            Choose the {chosen.animal}
          </Button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { HeroPortrait } from "./HeroPortrait";
import { Button } from "@/components/ui/Button";
import { HEROES, personId, type HeroId } from "@/lib/adventure/heroes";

/**
 * Who you'll be: ten people of the lake town, each just themselves (no
 * classes or strengths; everyone starts the same). Tap one to meet them,
 * then choose them.
 */
export function HeroPicker({ partnerHero, onChoose, busy }: { partnerHero: string | null; onChoose: (id: HeroId) => void; busy: boolean }) {
  const [picked, setPicked] = useState<HeroId | null>(null);
  const chosen = HEROES.find((h) => h.id === picked);
  return (
    <div className="space-y-3">
      <p className="text-ink-dim">Who will you be? Pick someone from the lake town. Everyone starts the same; what happens next is up to you and your friend.</p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label="People">
        {HEROES.map((h) => (
          <li key={h.id}>
            <button
              type="button"
              aria-pressed={picked === h.id}
              onClick={() => setPicked(h.id)}
              className={`slot flex w-full flex-col items-center gap-1 px-2 py-3 text-center hover:bg-panel-3 ${picked === h.id ? "outline outline-2 outline-join" : ""}`}
            >
              <HeroPortrait id={h.id} size={40} full />
              <span className="font-display text-[10px] text-ink">{h.name}</span>
              {personId(partnerHero) === h.id && <span className="text-[14px] text-locked">Your friend</span>}
            </button>
          </li>
        ))}
      </ul>
      {chosen && (
        <div className="slot flex flex-wrap items-center gap-3 px-3 py-3">
          <HeroPortrait id={chosen.id} size={72} />
          <div className="min-w-[11rem] flex-1">
            <div className="font-display text-[12px] text-ink">{chosen.fullName}</div>
            <p className="text-ink-dim">{chosen.blurb}</p>
            <p className="text-[16px] text-ink-faint">Likes: {chosen.likes}</p>
          </div>
          <Button variant="join" icon="check" busy={busy} onClick={() => onChoose(chosen.id)} className="w-full sm:w-auto">
            Be {chosen.name}
          </Button>
        </div>
      )}
    </div>
  );
}


"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { BUILDINGS, building, type BuildingId } from "@/lib/adventure/town";
import type { AdventureState } from "@/lib/adventure/state";

/**
 * The village you build together: twelve plots, paid for from the shared
 * coins. Tap an empty plot to build there.
 */
export function Village({ state, onBuild, busy }: { state: AdventureState; onBuild: (id: BuildingId, plot: number) => void; busy: boolean }) {
  const [plot, setPlot] = useState<number | null>(null);
  const standing = new Set(state.town.filter(Boolean));
  const available = BUILDINGS.filter((b) => !standing.has(b.id));
  return (
    <div className="space-y-3">
      <p className="text-ink-dim">
        Your village, shared with your friend. Coins come from the arena, training and the story: <span className="text-locked">🪙 {state.coins}</span>
      </p>
      <ul className="village grid grid-cols-4 gap-2" aria-label="Village plots">
        {state.town.map((id, i) => {
          const b = id ? building(id) : null;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={Boolean(b)}
                onClick={() => setPlot(plot === i ? null : i)}
                aria-pressed={plot === i}
                aria-label={b ? b.name : `Empty plot ${i + 1}: build here`}
                title={b ? b.blurb : "Build here"}
                className={`flex aspect-square w-full flex-col items-center justify-center gap-0 border-2 ${
                  b ? "border-black bg-panel-2" : plot === i ? "border-join bg-panel-3" : "border-dashed border-ink-faint bg-transparent hover:bg-panel-3"
                }`}
              >
                {b ? (
                  <>
                    <span className="text-[28px] leading-none" aria-hidden="true">
                      {b.emoji}
                    </span>
                    <span className="mt-1 text-[13px] leading-tight text-ink">{b.name}</span>
                  </>
                ) : (
                  <span className="text-ink-faint" aria-hidden="true">
                    +
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {plot !== null && (
        <div className="space-y-2">
          <div className="label !mb-0">Build on plot {plot + 1}</div>
          {available.length === 0 ? (
            <p className="text-ink-dim">Everything is built. More buildings are coming.</p>
          ) : (
            <ul className="space-y-1">
              {available.map((b) => (
                <li key={b.id} className="slot flex items-center gap-3 px-3 py-2">
                  <span className="text-[24px]" aria-hidden="true">
                    {b.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-ink">{b.name}</span>
                    <span className="block text-[16px] text-ink-dim">{b.blurb}</span>
                  </span>
                  <Button
                    size="sm"
                    variant={state.coins >= b.cost ? "join" : "dark"}
                    disabled={state.coins < b.cost || busy}
                    onClick={() => {
                      onBuild(b.id, plot);
                      setPlot(null);
                    }}
                  >
                    🪙 {b.cost}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useState, useSyncExternalStore } from "react";
import { HouseView } from "./HouseView";
import { Button } from "@/components/ui/Button";
import type { Action, AdventureState } from "@/lib/adventure/state";
import { BUILDINGS, building, scaledCost, type Cost } from "@/lib/adventure/town";
import {
  FIELDS,
  FIELD_MAX_LEVEL,
  FIELD_RATE,
  RESOURCES,
  capacity,
  comfort,
  describeCost,
  fieldCost,
  homeBoost,
  rates,
  settle,
  shortfall,
  type FieldKind,
  type Village as VillageState,
} from "@/lib/adventure/village";

/** The time, every couple of seconds (0 on the server), so the amounts tick up. */
const subscribeTick = (onTick: () => void) => {
  const id = window.setInterval(onTick, 2000);
  return () => window.clearInterval(id);
};
const tick = () => Math.floor(Date.now() / 2000) * 2000;
export function useNow(): number {
  return useSyncExternalStore(subscribeTick, tick, () => 0);
}

/**
 * The map is 6 × 6 tiles: the outer ring is the fields (numbered round from
 * the top left, clockwise), the middle 4 × 4 the village's building plots.
 */
type Tile = { kind: "field"; index: number } | { kind: "plot"; index: number };
const MAP: Tile[] = (() => {
  const ring: [number, number][] = [];
  for (let c = 0; c < 6; c++) ring.push([0, c]);
  for (let r = 1; r < 5; r++) ring.push([r, 5]);
  for (let c = 5; c >= 0; c--) ring.push([5, c]);
  for (let r = 4; r >= 1; r--) ring.push([r, 0]);
  const tiles: Tile[] = [];
  for (let r = 0; r < 6; r++)
    for (let c = 0; c < 6; c++) {
      const f = ring.findIndex(([rr, cc]) => rr === r && cc === c);
      tiles.push(f >= 0 ? { kind: "field", index: f } : { kind: "plot", index: (r - 1) * 4 + (c - 1) });
    }
  return tiles;
})();

const FIELD_TINT: Record<FieldKind, string> = { farm: "#e8d27a", woodcutter: "#5f9a4a", quarry: "#a7a39a" };

/**
 * The village you build together, a little like Travian: fields all around
 * make wood, stone and grain every hour, which (with the coins from the
 * arena, training and the story) build up the village in the middle. Tap any
 * tile to plant, build or raise it; houses can be furnished inside.
 */
export function Village({ state, onAct, busy }: { state: AdventureState; onAct: (action: Action) => Promise<string | null>; busy: boolean }) {
  const now = useNow();
  const [selected, setSelected] = useState<Tile | null>(null);
  const [inside, setInside] = useState<number | null>(null);
  const v = settle(state.village, state.town, now);
  const cap = capacity(v.levels, state.town);
  const per = rates(v, state.town);

  if (inside !== null && state.town[inside] === "house") {
    return <HouseView state={state} village={v} plot={inside} onAct={onAct} busy={busy} onBack={() => setInside(null)} />;
  }

  const homes = comfort(v);
  return (
    <div className="space-y-3">
      <ResourceBar village={v} coins={state.coins} cap={cap} per={per} />

      <ul className="mx-auto grid w-full max-w-[520px] grid-cols-6 gap-1 border-2 border-black p-1" style={{ background: "#7fb35a" }} aria-label="Fields and village">
        {MAP.map((tile) => {
          const isSelected = selected?.kind === tile.kind && selected.index === tile.index;
          if (tile.kind === "field") {
            const f = v.fields[tile.index];
            return (
              <li key={`f${tile.index}`}>
                <button
                  type="button"
                  onClick={() => setSelected(isSelected ? null : tile)}
                  aria-pressed={isSelected}
                  aria-label={f ? `${FIELDS[f.kind].name}, level ${f.level}` : `Empty field ${tile.index + 1}`}
                  className={`relative flex aspect-square w-full items-center justify-center border-2 ${isSelected ? "border-white" : f ? "border-black/40" : "border-dashed border-black/30"}`}
                  style={{ background: f ? FIELD_TINT[f.kind] : "#8fc46a" }}
                >
                  {f ? (
                    <>
                      <span className="text-[22px] leading-none" aria-hidden="true">
                        {FIELDS[f.kind].emoji}
                      </span>
                      <span className="absolute bottom-0 right-0 bg-black/60 px-0.5 text-[11px] leading-tight text-white">{f.level}</span>
                    </>
                  ) : (
                    <span className="text-[14px] text-black/40">+</span>
                  )}
                </button>
              </li>
            );
          }
          const id = state.town[tile.index];
          const b = id ? building(id) : null;
          const level = id ? v.levels[id] : undefined;
          return (
            <li key={`p${tile.index}`}>
              <button
                type="button"
                onClick={() => setSelected(isSelected ? null : tile)}
                aria-pressed={isSelected}
                aria-label={b ? `${b.name}${level ? `, level ${level}` : ""}` : `Empty plot ${tile.index + 1}: build here`}
                className={`relative flex aspect-square w-full items-center justify-center border-2 ${isSelected ? "border-white" : b ? "border-black/50" : "border-dashed border-black/30"}`}
                style={{ background: b ? "#e8d9b0" : "#d9c08a" }}
              >
                {b ? (
                  <>
                    <span className="text-[24px] leading-none" aria-hidden="true">
                      {b.emoji}
                    </span>
                    {level && <span className="absolute bottom-0 right-0 bg-black/60 px-0.5 text-[11px] leading-tight text-white">{level}</span>}
                  </>
                ) : (
                  <span className="text-[14px] text-black/40">+</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {selected ? (
        <TileSheet
          tile={selected}
          state={state}
          village={v}
          busy={busy}
          onAct={async (action) => {
            const line = await onAct(action);
            return line;
          }}
          onEnter={(plot) => setInside(plot)}
        />
      ) : (
        <p className="text-[16px] text-ink-faint">
          Tap a field to plant or raise it, or a plot in the village to build. The fields keep working while you&apos;re away.
        </p>
      )}

      <p className="text-[16px] text-ink-dim">
        🏠 Comfort {homes}
        {homes >= 10 ? ` · +${Math.round((homeBoost(v) - 1) * 100)}% XP from comfy homes` : " · furnish houses for more XP"} · storage {cap} each · 🪙 coins from
        the arena, training and the story
      </p>
    </div>
  );
}

function ResourceBar({ village, coins, cap, per }: { village: VillageState; coins: number; cap: number; per: Record<string, number> }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 border-2 border-black bg-panel-2 px-2 py-1 text-[17px]" aria-label="What the village has">
      {RESOURCES.map((r) => {
        const amount = Math.floor(village.resources[r.id]);
        return (
          <span key={r.id} title={`${r.name}: ${amount} of ${cap}, +${per[r.id]} an hour`} className={amount >= cap ? "text-locked" : "text-ink"}>
            {r.emoji} {amount}
            <span className="text-[14px] text-ink-faint">
              /{cap} +{per[r.id]}/h
            </span>
          </span>
        );
      })}
      <span className="text-ink">🪙 {coins}</span>
    </div>
  );
}

function CostButton({ cost, village, coins, busy, onClick, children }: { cost: Cost; village: VillageState; coins: number; busy: boolean; onClick: () => void; children: React.ReactNode }) {
  const missing = shortfall(cost, village, coins);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="join" disabled={busy || Boolean(missing)} onClick={onClick}>
        {children}
      </Button>
      <span className="text-[15px] text-ink-dim">{describeCost(cost)}</span>
      {missing && <span className="text-[14px] text-ink-faint">short of {missing}</span>}
    </div>
  );
}

function TileSheet({
  tile,
  state,
  village,
  busy,
  onAct,
  onEnter,
}: {
  tile: Tile;
  state: AdventureState;
  village: VillageState;
  busy: boolean;
  onAct: (action: Action) => Promise<string | null>;
  onEnter: (plot: number) => void;
}) {
  if (tile.kind === "field") {
    const f = village.fields[tile.index];
    if (!f) {
      return (
        <div className="slot space-y-2 px-3 py-2">
          <div className="text-ink">Plant a field here</div>
          {(Object.keys(FIELDS) as FieldKind[]).map((kind) => (
            <div key={kind} className="space-y-1">
              <div className="text-[16px] text-ink-dim">
                {FIELDS[kind].emoji} {FIELDS[kind].name}: {FIELDS[kind].blurb} Makes {FIELD_RATE[1]} {FIELDS[kind].makes} an hour.
              </div>
              <CostButton cost={fieldCost(kind, 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "field", plot: tile.index, kind })}>
                Plant a {FIELDS[kind].name.toLowerCase()}
              </CostButton>
            </div>
          ))}
        </div>
      );
    }
    const def = FIELDS[f.kind];
    return (
      <div className="slot space-y-2 px-3 py-2">
        <div className="text-ink">
          {def.emoji} {def.name} · level {f.level}
        </div>
        <div className="text-[16px] text-ink-dim">
          Makes {FIELD_RATE[f.level]} {def.makes} an hour
          {f.level < FIELD_MAX_LEVEL ? ` (${FIELD_RATE[f.level + 1]} at level ${f.level + 1}).` : ", as much as a field can."}
        </div>
        {f.level < FIELD_MAX_LEVEL && (
          <CostButton cost={fieldCost(f.kind, f.level + 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "field", plot: tile.index })}>
            Raise to level {f.level + 1}
          </CostButton>
        )}
      </div>
    );
  }

  const id = state.town[tile.index];
  if (!id) {
    const counts = new Map<string, number>();
    for (const t of state.town) if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
    const options = BUILDINGS.filter((b) => (counts.get(b.id) ?? 0) < (b.max ?? 1));
    return (
      <div className="slot space-y-3 px-3 py-2">
        <div className="text-ink">Build on plot {tile.index + 1}</div>
        {options.length === 0 && <p className="text-ink-dim">Everything&apos;s built!</p>}
        {options.map((b) => (
          <div key={b.id} className="space-y-1">
            <div className="text-[16px] text-ink-dim">
              <span className="text-ink">
                {b.emoji} {b.name}
              </span>
              {b.max ? ` (${counts.get(b.id) ?? 0} of ${b.max})` : ""}: {b.blurb}
            </div>
            <CostButton cost={b.cost} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "build", building: b.id, plot: tile.index })}>
              Build
            </CostButton>
          </div>
        ))}
      </div>
    );
  }

  const b = building(id);
  const level = village.levels[id] ?? 1;
  return (
    <div className="slot space-y-2 px-3 py-2">
      <div className="text-ink">
        {b.emoji} {b.name}
        {b.maxLevel ? ` · level ${level}` : ""}
      </div>
      <div className="text-[16px] text-ink-dim">{b.blurb}</div>
      {b.id === "warehouse" && <div className="text-[16px] text-ink-dim">Holds {capacity(village.levels, state.town)} of each.</div>}
      {b.maxLevel && level < b.maxLevel && (
        <CostButton cost={scaledCost(b.cost, level + 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "upgrade", building: b.id })}>
          Raise to level {level + 1}
        </CostButton>
      )}
      {b.house && (
        <Button variant="join" icon="door" onClick={() => onEnter(tile.index)}>
          Go inside
        </Button>
      )}
    </div>
  );
}


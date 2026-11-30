"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { HouseView } from "./HouseView";
import { Button } from "@/components/ui/Button";
import type { Action, AdventureState } from "@/lib/adventure/state";
import { BUILDINGS, building, scaledCost, type Cost } from "@/lib/adventure/town";
import {
  FIELDS,
  FIELD_CELLS,
  FIELD_MAX_LEVEL,
  FILL_HOURS,
  RESOURCES,
  capacity,
  comfort,
  describeCost,
  fieldCost,
  fieldRate,
  homeBoost,
  neighbourBoost,
  neighbours,
  rates,
  ready,
  readyAll,
  shortfall,
  type FieldKind,
  type Village as VillageState,
} from "@/lib/adventure/village";

/** The time, every couple of seconds (0 on the server), so the fields fill up on screen. */
const subscribeTick = (onTick: () => void) => {
  const id = window.setInterval(onTick, 2000);
  return () => window.clearInterval(id);
};
const tick = () => Math.floor(Date.now() / 2000) * 2000;
export function useNow(): number {
  return useSyncExternalStore(subscribeTick, tick, () => 0);
}

type Tile = { kind: "field"; index: number } | { kind: "plot"; index: number };
/** The 6 × 6 map: the ring of fields round the village's 4 × 4 plots. */
const MAP: Tile[] = Array.from({ length: 36 }, (_, i) => {
  const r = Math.floor(i / 6);
  const c = i % 6;
  const f = FIELD_CELLS.findIndex(([rr, cc]) => rr === r && cc === c);
  return f >= 0 ? { kind: "field", index: f } : { kind: "plot", index: (r - 1) * 4 + (c - 1) };
});

const FIELD_TINT: Record<FieldKind, string> = { grove: "#5f9a4a", pasture: "#a8d07a", beehive: "#e8c45a", cave: "#8a8ea8", meadow: "#e8a8c8", pond: "#6fb0e0" };

/**
 * The village you build together. Fields all around grow timber, wool, honey
 * and crystals, filling up while you're away; Harvest brings in everything
 * ready. Meadows and ponds help the fields beside them. Building plots in the
 * middle; houses can be furnished inside.
 */
export function Village({ state, onAct, busy }: { state: AdventureState; onAct: (action: Action) => Promise<string | null>; busy: boolean }) {
  const now = useNow();
  const [selected, setSelected] = useState<Tile | null>(null);
  const [inside, setInside] = useState<number | null>(null);
  const v = state.village;
  const cap = capacity(v.levels, state.town);
  const waiting = readyAll(v, state.town, now);
  const anyReady = RESOURCES.some((r) => Math.floor(waiting[r.id]) > 0);

  if (inside !== null && state.town[inside] === "house") {
    return <HouseView state={state} village={v} plot={inside} onAct={onAct} busy={busy} onBack={() => setInside(null)} />;
  }

  const homes = comfort(v);
  return (
    <div className="space-y-3">
      <ResourceBar village={v} coins={state.coins} cap={cap} per={rates(v, state.town)} />

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="join" disabled={busy || !anyReady} onClick={() => void onAct({ type: "harvest" })}>
          Harvest
        </Button>
        <span className="text-[16px] text-ink-dim">
          {anyReady
            ? `Ready: ${RESOURCES.filter((r) => Math.floor(waiting[r.id]) > 0)
                .map((r) => `${r.emoji} ${Math.floor(waiting[r.id])}`)
                .join(" · ")}`
            : "Nothing ready yet: the fields are growing."}
        </span>
      </div>

      <ul className="mx-auto grid w-full max-w-[520px] grid-cols-6 gap-1 border-2 border-black p-1" style={{ background: "#7fb35a" }} aria-label="Fields and village">
        {MAP.map((tile) => {
          const isSelected = selected?.kind === tile.kind && selected.index === tile.index;
          const toggle = () => setSelected(isSelected ? null : tile);
          if (tile.kind === "field") {
            const f = v.fields[tile.index];
            const def = f ? FIELDS[f.kind] : null;
            const full = f && def?.makes ? ready(v, state.town, tile.index, now) / (fieldRate(v, state.town, tile.index) * FILL_HOURS || 1) : 0;
            return (
              <li key={`f${tile.index}`}>
                <button
                  type="button"
                  onClick={toggle}
                  aria-pressed={isSelected}
                  aria-label={f && def ? `${def.name}${def.rate ? `, level ${f.level}` : ""}` : `Empty field ${tile.index + 1}`}
                  className={`relative flex aspect-square w-full items-center justify-center border-2 ${isSelected ? "border-white" : f ? "border-black/40" : "border-dashed border-black/30"}`}
                  style={{ background: f ? FIELD_TINT[f.kind] : "#8fc46a" }}
                >
                  {f && def ? (
                    <>
                      <span className="text-[22px] leading-none" aria-hidden="true">
                        {def.emoji}
                      </span>
                      {def.rate && <span className="absolute right-0 top-0 bg-black/60 px-0.5 text-[11px] leading-tight text-white">{f.level}</span>}
                      {def.makes && (
                        <span className="absolute inset-x-0.5 bottom-0.5 h-1.5 border border-black/50 bg-black/20" aria-hidden="true">
                          <span className={`block h-full ${full >= 1 ? "bg-locked" : "bg-white"}`} style={{ width: `${Math.round(Math.min(1, full) * 100)}%` }} />
                        </span>
                      )}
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
          const level = id && b?.maxLevel ? (v.levels[id] ?? 1) : undefined;
          return (
            <li key={`p${tile.index}`}>
              <button
                type="button"
                onClick={toggle}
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
                    {level && <span className="absolute right-0 top-0 bg-black/60 px-0.5 text-[11px] leading-tight text-white">{level}</span>}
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
        <TileSheet tile={selected} state={state} now={now} busy={busy} onAct={onAct} onEnter={(plot) => setInside(plot)} />
      ) : (
        <p className="text-[16px] text-ink-faint">
          Tap a field to make or raise it, or a plot in the village to build. Fields fill up over {FILL_HOURS} hours while you&apos;re away; a flower meadow or a pond helps the fields beside it.
        </p>
      )}

      <p className="text-[16px] text-ink-dim">
        🏠 Comfort {homes}
        {homes >= 10 ? ` · +${Math.round((homeBoost(v) - 1) * 100)}% XP from comfy homes` : " · furnish houses for more XP"} · the storehouse keeps {cap} of each · 🪙 coins
        come from the arena, training and the story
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
          <span key={r.id} title={`${r.name}: ${amount} of ${cap}; the fields grow ${Math.round(per[r.id])} an hour`} className={amount >= cap ? "text-locked" : "text-ink"}>
            {r.emoji} {amount}
            <span className="text-[14px] text-ink-faint">/{cap}</span>
          </span>
        );
      })}
      <span className="text-ink">🪙 {coins}</span>
    </div>
  );
}

function CostButton({ cost, village, coins, busy, onClick, children }: { cost: Cost; village: VillageState; coins: number; busy: boolean; onClick: () => void; children: ReactNode }) {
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
  now,
  busy,
  onAct,
  onEnter,
}: {
  tile: Tile;
  state: AdventureState;
  now: number;
  busy: boolean;
  onAct: (action: Action) => Promise<string | null>;
  onEnter: (plot: number) => void;
}) {
  const village = state.village;
  if (tile.kind === "field") {
    const f = village.fields[tile.index];
    if (!f) {
      return (
        <div className="slot space-y-2 px-3 py-2">
          <div className="text-ink">Make something here</div>
          {(Object.keys(FIELDS) as FieldKind[]).map((kind) => {
            const def = FIELDS[kind];
            return (
              <div key={kind} className="space-y-1">
                <div className="text-[16px] text-ink-dim">
                  <span className="text-ink">
                    {def.emoji} {def.name}
                  </span>
                  : {def.blurb}
                  {def.makes && def.rate ? ` About ${def.rate[1]} ${def.makes} an hour.` : ""}
                </div>
                <CostButton cost={fieldCost(kind, 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "field", plot: tile.index, kind })}>
                  Make a {def.name.toLowerCase()}
                </CostButton>
              </div>
            );
          })}
        </div>
      );
    }
    const def = FIELDS[f.kind];
    const boost = neighbourBoost(village.fields, tile.index);
    /** "the flower meadow", "2 flower meadows and the pond". */
    const named = (kinds: FieldKind[]) => {
      const counts = new Map<FieldKind, number>();
      for (const k of kinds) counts.set(k, (counts.get(k) ?? 0) + 1);
      return [...counts].map(([k, n]) => (n === 1 ? `the ${FIELDS[k].name.toLowerCase()}` : `${n} ${FIELDS[k].name.toLowerCase()}s`));
    };
    const around = neighbours(tile.index)
      .map((i) => village.fields[i])
      .filter((n) => n !== null);
    const helpers = named(around.filter((n) => FIELDS[n.kind].helps?.[f.kind]).map((n) => n.kind));
    const helped = named(around.filter((n) => def.helps?.[n.kind]).map((n) => n.kind));
    const rate = fieldRate(village, state.town, tile.index);
    return (
      <div className="slot space-y-2 px-3 py-2">
        <div className="text-ink">
          {def.emoji} {def.name}
          {def.rate ? ` · level ${f.level}` : ""}
        </div>
        <div className="text-[16px] text-ink-dim">{def.blurb}</div>
        {def.makes && (
          <div className="text-[16px] text-ink-dim">
            Grows {Math.round(rate * 10) / 10} {def.makes} an hour, up to {Math.round(rate * FILL_HOURS)}; {Math.floor(ready(village, state.town, tile.index, now))} ready now.
            {boost > 1 && ` (${Math.round((boost - 1) * 100)}% more thanks to ${helpers.join(" and ")} beside it.)`}
          </div>
        )}
        {def.helps && (
          <div className="text-[16px] text-ink-dim">{helped.length ? `Helping: ${helped.join(", ")}.` : "Nothing beside it to help yet."}</div>
        )}
        {def.rate && f.level < FIELD_MAX_LEVEL && (
          <CostButton cost={fieldCost(f.kind, f.level + 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "field", plot: tile.index })}>
            Raise to level {f.level + 1} ({def.rate[f.level + 1]}/h)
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
      {b.id === "warehouse" && <div className="text-[16px] text-ink-dim">Keeps {capacity(village.levels, state.town)} of each.</div>}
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

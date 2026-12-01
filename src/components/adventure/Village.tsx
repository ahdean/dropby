"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useNow } from "./useNow";
import { LotView } from "./lot/LotView";
import { BUILDING_ART, EMPTY_FIELD, EMPTY_PLOT, WILD, fieldArt } from "./village-art";
import { TilePicture, VillageMap, type MapCell, type MapTile } from "./VillageMap";
import { Button } from "@/components/ui/Button";
import type { Action, AdventureState } from "@/lib/adventure/state";
import { BUILDINGS, building, maxCount, scaledCost, type Cost } from "@/lib/adventure/town";
import {
  FIELDS,
  FIELD_CELLS,
  FIELD_MAX_LEVEL,
  MAX_STAGE,
  PLOT_CELLS,
  STAGES,
  buildingCount,
  whyNotExpand,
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


type Tile = MapTile;

/** Where each plot and field is on the map. */
const PLACE = new Map<string, Exclude<MapTile, { kind: "wild" }>>([
  ...PLOT_CELLS.map(([r, c], index) => [`${r},${c}`, { kind: "plot" as const, index }] as const),
  ...FIELD_CELLS.map(([r, c], index) => [`${r},${c}`, { kind: "field" as const, index }] as const),
]);

/** The map's tiles: the village as it is, and the land it can grow into next (wild, for now). */
function mapCells(state: AdventureState, now: number): { cells: MapCell[]; rows: number; cols: number } {
  const v = state.village;
  const open = STAGES[v.stage];
  const shown = STAGES[Math.min(MAX_STAGE, v.stage + 1)];
  const cells: MapCell[] = [];
  for (let r = 0; r < shown.rows; r++) {
    for (let c = 0; c < shown.cols; c++) {
      const place = PLACE.get(`${r},${c}`)!;
      const locked = place.kind === "plot" ? place.index >= open.plots : place.index >= open.fields;
      if (locked) {
        cells.push({ r, c, tile: { kind: "wild", row: r, col: c }, src: WILD[(r * 7 + c * 3) % WILD.length], label: `Wild land: the ${open.name.toLowerCase()} can grow here`, locked: true });
      } else if (place.kind === "plot") {
        const id = state.town[place.index];
        const b = id ? building(id) : null;
        const level = id && b?.maxLevel ? (v.levels[id] ?? 1) : undefined;
        cells.push({ r, c, tile: place, src: id ? BUILDING_ART[id] : EMPTY_PLOT, label: b ? `${b.name}${level ? `, level ${level}` : ""}` : `Empty plot ${place.index + 1}: build here` });
      } else {
        const f = v.fields[place.index];
        const def = f ? FIELDS[f.kind] : null;
        const cap = f && def?.makes ? fieldRate(v, state.town, place.index) * FILL_HOURS : 0;
        const full = cap ? ready(v, state.town, place.index, now) / cap : 0;
        const emoji = def?.makes ? RESOURCES.find((x) => x.id === def.makes)!.emoji : undefined;
        cells.push({
          r,
          c,
          tile: place,
          src: f ? fieldArt(f.kind, f.level) : EMPTY_FIELD,
          label: f && def ? `${def.name}${def.rate ? `, level ${f.level}` : ""}${full >= 0.5 ? `, ${Math.round(Math.min(1, full) * 100)}% ready` : ""}` : `Empty field ${place.index + 1}`,
          bubble: full >= 0.5 ? emoji : undefined,
          full: full >= 1,
        });
      }
    }
  }
  return { cells, rows: shown.rows, cols: shown.cols };
}

/**
 * The village you build together. Fields all around grow timber, wool, honey
 * and crystals, filling up while you're away; Harvest brings in everything
 * ready. Meadows and ponds help the fields beside them. Building plots in the
 * middle; every building can be gone into, to build, decorate and improve.
 */
export function Village({ state, me, onAct, busy }: { state: AdventureState; me: string; onAct: (action: Action) => Promise<string | null>; busy: boolean }) {
  const now = useNow();
  const [selected, setSelected] = useState<Tile | null>(null);
  const [inside, setInside] = useState<number | null>(null);
  const v = state.village;
  const cap = capacity(v, state.town);
  const waiting = readyAll(v, state.town, now);
  const anyReady = RESOURCES.some((r) => Math.floor(waiting[r.id]) > 0);
  // The fields' bubbles change slowly: redraw the map once a minute at most.
  const minute = Math.floor(now / 60_000);
  const map = useMemo(() => mapCells(state, minute * 60_000), [state, minute]);

  if (inside !== null && state.town[inside]) {
    return <LotView state={state} me={me} plot={inside} onAct={onAct} busy={busy} onBack={() => setInside(null)} />;
  }

  const homes = comfort(v, state.town);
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

      <VillageMap cells={map.cells} rows={map.rows} cols={map.cols} selected={selected} onSelect={setSelected} />

      {selected ? (
        <TileSheet tile={selected} state={state} now={now} busy={busy} onAct={onAct} onEnter={(plot) => setInside(plot)} />
      ) : (
        <p className="text-[16px] text-ink-faint">
          Tap a field to make or raise it, or a plot in the village to build. Fields fill up over {FILL_HOURS} hours while you&apos;re away; a flower meadow or a pond helps the fields beside it.
        </p>
      )}

      <Growing state={state} busy={busy} onAct={onAct} />

      <p className="text-[16px] text-ink-dim">
        🏠 Comfort {homes}
        {homes >= 10 ? ` · +${Math.round((homeBoost(v, state.town) - 1) * 100)}% XP from comfy homes` : " · furnish houses (and give them what a home needs) for more XP"} · the storehouse keeps {cap} of each · 🪙 coins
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
  if (tile.kind === "wild") {
    return (
      <div className="slot space-y-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <TilePicture src={WILD[(tile.row * 7 + tile.col * 3) % WILD.length]} size={72} ground="#5f8a45" />
          <div className="text-[16px] text-ink-dim">
            <div className="text-ink">Wild land</div>
            Woods and rocks for now. When the {STAGES[village.stage].name.toLowerCase()} grows, this becomes new plots to build on and fields to make.
          </div>
        </div>
        <Growing state={state} busy={busy} onAct={onAct} compact />
      </div>
    );
  }
  if (tile.kind === "field") {
    const f = village.fields[tile.index];
    if (!f) {
      return (
        <div className="slot space-y-2 px-3 py-2">
          <div className="text-ink">Make something here</div>
          {(Object.keys(FIELDS) as FieldKind[]).map((kind) => {
            const def = FIELDS[kind];
            return (
              <div key={kind} className="flex items-start gap-2">
                <TilePicture src={fieldArt(kind, 1)} size={64} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-[16px] text-ink-dim">
                    <span className="text-ink">{def.name}</span>: {def.blurb}
                    {def.makes && def.rate ? ` About ${def.rate[1]} ${def.makes} an hour.` : ""}
                  </div>
                  <CostButton cost={fieldCost(kind, 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "field", plot: tile.index, kind })}>
                    Make a {def.name.toLowerCase()}
                  </CostButton>
                </div>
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
        <div className="flex items-center gap-3">
          <TilePicture src={fieldArt(f.kind, f.level)} size={96} />
          <div className="min-w-0">
            <div className="text-ink">
              {def.name}
              {def.rate ? ` · level ${f.level}` : ""}
            </div>
            <div className="text-[16px] text-ink-dim">{def.blurb}</div>
          </div>
        </div>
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
    const stage = village.stage;
    const options = BUILDINGS.filter((b) => (b.stage ?? 0) <= stage && (counts.get(b.id) ?? 0) < maxCount(b, stage));
    const later = BUILDINGS.filter((b) => (b.stage ?? 0) === stage + 1);
    return (
      <div className="slot space-y-3 px-3 py-2">
        <div className="text-ink">Build on plot {tile.index + 1}</div>
        {options.length === 0 && <p className="text-ink-dim">Everything&apos;s built!</p>}
        {options.map((b) => {
          const most = maxCount(b, stage);
          return (
            <div key={b.id} className="flex items-start gap-2">
              <TilePicture src={BUILDING_ART[b.id]} size={64} ground="#d9c9a3" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-[16px] text-ink-dim">
                  <span className="text-ink">{b.name}</span>
                  {most > 1 ? ` (${counts.get(b.id) ?? 0} of ${most})` : ""}: {b.blurb}
                </div>
                <CostButton cost={b.cost} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "build", building: b.id, plot: tile.index })}>
                  Build
                </CostButton>
              </div>
            </div>
          );
        })}
        {later.length > 0 && (
          <div className="space-y-1 border-t-2 border-black/20 pt-2">
            <div className="text-[15px] text-ink-faint">When the {STAGES[stage].name.toLowerCase()} grows into a {STAGES[stage + 1].name.toLowerCase()}:</div>
            <div className="flex flex-wrap gap-1">
              {later.map((b) => (
                <span key={b.id} className="flex items-center gap-1 text-[14px] text-ink-faint" title={b.blurb}>
                  <TilePicture src={BUILDING_ART[b.id]} size={36} ground="#d9c9a3" />
                  {b.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  const b = building(id);
  const level = village.levels[id] ?? 1;
  return (
    <div className="slot space-y-2 px-3 py-2">
      <div className="flex items-center gap-3">
        <TilePicture src={BUILDING_ART[b.id]} size={112} ground="#d9c9a3" />
        <div className="min-w-0">
          <div className="text-ink">
            {b.name}
            {b.maxLevel ? ` · level ${level}` : ""}
          </div>
          <div className="text-[16px] text-ink-dim">{b.blurb}</div>
        </div>
      </div>
      {b.id === "warehouse" && <div className="text-[16px] text-ink-dim">Keeps {capacity(village, state.town)} of each.</div>}
      {b.maxLevel && level < b.maxLevel && (
        <CostButton cost={scaledCost(b.cost, level + 1)} village={village} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "upgrade", building: b.id })}>
          Raise to level {level + 1}
        </CostButton>
      )}
      <Button variant="join" icon="door" onClick={() => onEnter(tile.index)}>
        {b.house ? "Go inside: furnish, build and garden" : "Go inside: improve and decorate"}
      </Button>
    </div>
  );
}

/** How far the village has grown, and growing it into the next stage. */
function Growing({ state, busy, onAct, compact = false }: { state: AdventureState; busy: boolean; onAct: (action: Action) => Promise<string | null>; compact?: boolean }) {
  const v = state.village;
  const now = STAGES[v.stage];
  if (v.stage >= MAX_STAGE) {
    return compact ? null : <p className="text-[16px] text-ink-dim">🏰 A {now.name.toLowerCase()} of {now.plots} plots and {now.fields} fields: as big as it gets.</p>;
  }
  const next = STAGES[v.stage + 1];
  const have = buildingCount(state.town);
  const why = whyNotExpand(v, state.town);
  const newOnes = BUILDINGS.filter((b) => b.stage === v.stage + 1);
  return (
    <div className={compact ? "space-y-1" : "slot space-y-2 px-3 py-2"}>
      <div className="text-ink">
        Grow into a {next.name.toLowerCase()}
        <span className="text-[15px] text-ink-dim">
          {" "}
          · {next.plots - now.plots} more plots, {next.fields - now.fields} more fields, {newOnes.length} new kinds of building and room for more houses
        </span>
      </div>
      <div className="flex items-center gap-2 text-[15px] text-ink-dim">
        <span className="relative h-3 w-40 overflow-hidden border-2 border-black bg-panel-2" aria-hidden="true">
          <span className="absolute inset-y-0 left-0 bg-locked" style={{ width: `${Math.min(100, (have / next.needs) * 100)}%` }} />
        </span>
        {have} of {next.needs} buildings
      </div>
      {why ? (
        <p className="text-[15px] text-ink-faint">{why}</p>
      ) : (
        <CostButton cost={next.cost} village={v} coins={state.coins} busy={busy} onClick={() => void onAct({ type: "expand" })}>
          Grow into a {next.name.toLowerCase()}
        </CostButton>
      )}
    </div>
  );
}

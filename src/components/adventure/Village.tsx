"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNow } from "./useNow";
import { calmDown, warmUp } from "./person-sprites";
import { StreetGame, type Townsperson } from "./street-game";
import { EXAMPLES, lookOf } from "@/lib/adventure/looks";
import type { Streets } from "@/lib/adventure/stroll";
import { LotView } from "./lot/LotView";
import { BUILDING_ART, WILD, fieldArt } from "./village-art";
import { startingLot } from "./village-scene";
import { setOwnStyles } from "./lot/render";
import { VILLAGE, describe, heightAt } from "@/lib/adventure/sf";
import { TilePicture, VillageMap, type MapCell, type MapTile } from "./VillageMap";
import { Button } from "@/components/ui/Button";
import { useNoteOnLeaving, useRecalled, useRemembered } from "@/lib/remember";
import type { Action, AdventureState } from "@/lib/adventure/state";
import { dollars } from "@/lib/adventure/money";
import { CityHomes, OwnedHomes } from "./CityHomes";
import { BUILDINGS, building, maxCount, scaledCost, type BuildingId, type Cost } from "@/lib/adventure/town";
import {
  FIELDS,
  FIELD_CELLS,
  FIELD_MAX_LEVEL,
  MAX_STAGE,
  PLOT_CELLS,
  STAGES,
  VILLAGE_COLS,
  VILLAGE_ROWS,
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
const PLACE = new Map<string, Extract<MapTile, { kind: "plot" | "field" }>>([
  ...PLOT_CELLS.map(([r, c], index) => [`${r},${c}`, { kind: "plot" as const, index }] as const),
  ...FIELD_CELLS.map(([r, c], index) => [`${r},${c}`, { kind: "field" as const, index }] as const),
]);

/** The colour groups on the map, so it's easy to tell what's what (shown in a key under it). */
export const GROUPS = {
  homes: { name: "Homes", color: "#e0584a" },
  workshops: { name: "Workshops", color: "#ee9a3a" },
  training: { name: "Training", color: "#4a78c2" },
  learning: { name: "Learning", color: "#2fb0a8" },
  community: { name: "Community", color: "#c86ad0" },
  parks: { name: "Parks", color: "#7ac84a" },
  timber: { name: "Timber", color: "#2f7a2a" },
  wool: { name: "Wool", color: "#f4f0e0" },
  honey: { name: "Honey", color: "#f2c94c" },
  crystal: { name: "Crystals", color: "#8a5ae0" },
  helpers: { name: "Meadows & ponds", color: "#5ab4ec" },
} as const;
export type Group = keyof typeof GROUPS;

const BUILDING_GROUP: Record<BuildingId, Group> = {
  house: "homes",
  cottage: "homes",
  warehouse: "workshops",
  sawmill: "workshops",
  weaver: "workshops",
  apiary: "workshops",
  gemcutter: "workshops",
  bakery: "workshops",
  harbor: "workshops",
  yard: "training",
  forge: "training",
  tower: "training",
  stables: "training",
  colosseum: "training",
  castle: "training",
  library: "learning",
  school: "learning",
  university: "learning",
  observatory: "learning",
  museum: "learning",
  well: "community",
  garden: "community",
  shrine: "community",
  market: "community",
  bathhouse: "community",
  townhall: "community",
  park: "parks",
  fountain: "parks",
  statue: "parks",
  oldoak: "parks",
};
const FIELD_GROUP: Record<FieldKind, Group> = { grove: "timber", pasture: "wool", beehive: "honey", cave: "crystal", meadow: "helpers", pond: "helpers" };

/**
 * The village's lots on the map: the village as it is, and all the land it
 * can grow into (wild for now, in the dark: the next stage's land a little
 * lit, the stage after that darker still). The city is all round it.
 */
function mapCells(state: AdventureState, now: number): { cells: MapCell[]; open: { r0: number; c0: number; r1: number; c1: number } } {
  const v = state.village;
  const open = STAGES[v.stage];
  const cells: MapCell[] = [];
  /** Which stage first opens a plot or field. */
  const stageOf = (place: Extract<MapTile, { kind: "plot" | "field" }>) => STAGES.findIndex((st) => (place.kind === "plot" ? place.index < st.plots : place.index < st.fields));
  for (let r = 0; r < VILLAGE_ROWS; r++) {
    for (let c = 0; c < VILLAGE_COLS; c++) {
      const place = PLACE.get(`${r},${c}`);
      if (!place) continue;
      const opens = stageOf(place);
      if (opens > v.stage) {
        const st = STAGES[opens];
        cells.push({ r, c, tile: { kind: "wild", row: r, col: c }, art: { kind: "wild", seed: r * 131 + c * 17 + 5 }, label: `Wild land: opens when you grow into a ${st.name.toLowerCase()}`, locked: true, dark: opens - v.stage });
      } else if (place.kind === "plot") {
        const id = state.town[place.index];
        const b = id ? building(id) : null;
        const level = id && b?.maxLevel ? (v.levels[id] ?? 1) : undefined;
        const group = id ? BUILDING_GROUP[id] : undefined;
        const stored = id ? v.lots[String(place.index)] : undefined;
        cells.push({
          r,
          c,
          tile: place,
          art: id ? { kind: "lot", lot: stored && stored.b === id ? stored : startingLot(id) } : { kind: "emptyPlot", seed: place.index + 1 },
          label: b ? `${b.name}${level ? `, level ${level}` : ""} (${GROUPS[group!].name})` : `Empty plot ${place.index + 1}: build here`,
          group,
          color: group && GROUPS[group].color,
          emoji: b?.emoji,
        });
      } else {
        const f = v.fields[place.index];
        const def = f ? FIELDS[f.kind] : null;
        const cap = f && def?.makes ? fieldRate(v, state.town, place.index) * FILL_HOURS : 0;
        const full = cap ? ready(v, state.town, place.index, now) / cap : 0;
        const emoji = def?.makes ? RESOURCES.find((x) => x.id === def.makes)!.emoji : undefined;
        const group = f ? FIELD_GROUP[f.kind] : undefined;
        cells.push({
          r,
          c,
          tile: place,
          art: f ? { kind: "field", field: f.kind, level: f.level, seed: r * 131 + c * 17 + 3 } : { kind: "emptyField", seed: r * 131 + c * 17 + 9 },
          label: f && def ? `${def.name}${def.rate ? `, level ${f.level}` : ""}${full >= 0.5 ? `, ${Math.round(Math.min(1, full) * 100)}% ready` : ""}` : `Empty field ${place.index + 1}`,
          bubble: full >= 0.5 ? emoji : undefined,
          full: full >= 1,
          group,
          color: group && GROUPS[group].color,
        });
      }
    }
  }
  return { cells, open: open.box };
}

/** The village's streets, from its cells: the land that's open, and the buildings to go into. */
function streetsOf(cells: MapCell[]): Streets {
  return {
    open: new Set(cells.filter((c) => !c.locked).map((c) => `${c.r},${c.c}`)),
    doors: cells.flatMap((c) => (c.art.kind === "lot" && c.tile.kind === "plot" ? [{ plot: c.tile.index, name: building(c.art.lot.b).name, emoji: c.emoji ?? "🏠", r: c.r, c: c.c }] : [])),
  };
}

/** Who's about in the village: you and your friend, the characters you've both saved, and a few townspeople (more as it grows). */
function townspeople(state: AdventureState, me: string, friend: string): Townsperson[] {
  const partner = Object.keys(state.players).find((id) => id !== me);
  const out: Townsperson[] = [{ key: "me", name: "You", look: lookOf(state.players[me]), mine: true }];
  if (partner) out.push({ key: "friend", name: friend, look: lookOf(state.players[partner]), mine: false });
  for (const [id, p] of Object.entries(state.players)) for (const c of p.cast.slice(0, 4)) out.push({ key: `${id}:${c.id}`, name: c.name, look: c.look, mine: false });
  const built = state.town.filter(Boolean).length;
  const want = Math.min(12, 5 + Math.floor(built / 2));
  const known = new Set(out.map((p) => p.name));
  for (let i = 0; out.length < want && i < EXAMPLES.length; i++) {
    const e = EXAMPLES[(i * 17 + 6) % EXAMPLES.length];
    if (!known.has(e.name)) out.push({ key: `town${i}`, name: e.name, look: e.look, mine: false });
  }
  return out;
}

/**
 * The village you build together. Fields all around grow timber, wool, honey
 * and crystals, filling up while you're away; Harvest brings in everything
 * ready. Meadows and ponds help the fields beside them. Building plots in the
 * middle; every building can be gone into, to build, decorate and improve.
 */
export function Village({ state, me, friend, onAct, busy }: { state: AdventureState; me: string; /** What to call your friend. */ friend: string; onAct: (action: Action) => Promise<string | null>; busy: boolean }) {
  const now = useNow();
  // (a refresh comes back to the same building, or the same spot on the map)
  const [selected, setSelected] = useRemembered<Tile | null>("village.selected", null, { untilClosed: true });
  const [inside, setInside] = useRemembered<number | null>("village.inside", null);
  const [focus, setFocus] = useState<Group | null>(null);
  const v = state.village;
  // The village's own patterns, for drawing the walls and floors that use them.
  setOwnStyles(v.styles);
  const cap = capacity(v, state.town);
  const waiting = readyAll(v, state.town, now);
  const anyReady = RESOURCES.some((r) => Math.floor(waiting[r.id]) > 0);
  // The fields' bubbles change slowly: redraw the map once a minute at most.
  const minute = Math.floor(now / 60_000);
  const map = useMemo(() => mapCells(state, minute * 60_000), [state, minute]);

  // The people about: the two of you, the characters you've both saved, and townspeople.
  const streets = useMemo(() => streetsOf(map.cells), [map]);
  const people = useMemo(() => townspeople(state, me, friend), [state, me, friend]);
  const spot = useRecalled("village.spot", (saved) => saved as ReturnType<StreetGame["spot"]>);
  const [street] = useState(() => new StreetGame(streets, people, spot));
  useNoteOnLeaving("village.spot", () => street.spot());
  /** Your hero walked in (so they're in the building, and come out at its door). */
  const [arriving, setArriving] = useState(false);
  /** The map or the building fills the screen: it stays so going in and out. */
  const [full, setFull] = useRemembered("village.full", false, { untilClosed: true });
  useEffect(() => street.setStreets(streets), [street, streets]);
  useEffect(() => {
    street.setPeople(people);
  }, [street, people]);
  useEffect(() => {
    street.tell((plot) => {
      setArriving(true);
      setInside(plot);
    });
    if (spot?.walking) street.walk(true);
    return () => street.walk(false);
  }, [setInside, spot, street]);
  const showing = inside === null;
  useEffect(() => {
    if (!showing) return;
    for (const p of people) warmUp(p.look, ["walk"], [1, 3]);
    return calmDown;
  }, [showing, people]);

  const leave = () => {
    // (your hero's outside it now, whichever way you went in)
    if (inside !== null) street.comeOut(inside);
    setArriving(false);
    setInside(null);
  };
  if (inside !== null && state.town[inside]) {
    return <LotView state={state} me={me} friend={friend} plot={inside} onAct={onAct} busy={busy} arriving={arriving} startFull={full} onFull={setFull} onBack={leave} onLeave={() => {
      leave();
      street.walk(true);
    }} />;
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

      <VillageMap cells={map.cells} open={map.open} selected={selected} onSelect={setSelected} focus={focus} pins={state.homes} street={street} startFull={full} onFull={setFull} />
      <MapKey cells={map.cells} focus={focus} onFocus={setFocus} />

      {selected ? (
        <TileSheet tile={selected} state={state} now={now} busy={busy} onAct={onAct} onEnter={(plot) => setInside(plot)} />
      ) : (
        <p className="text-[16px] text-ink-faint">
          Tap a field to make or raise it, or a plot in the village to build; tap anywhere in the city round it to see what&apos;s there. Fields fill up over {FILL_HOURS} hours while you&apos;re away; a flower meadow or a pond helps the fields beside it.
        </p>
      )}

      <Growing state={state} busy={busy} onAct={onAct} />
      <OwnedHomes state={state} busy={busy} onAct={onAct} />

      <p className="text-[16px] text-ink-dim">
        🏠 Comfort {homes}
        {homes >= 10 ? ` · +${Math.round((homeBoost(v, state.town) - 1) * 100)}% XP from comfy homes` : " · furnish houses (and give them what a home needs) for more XP"} · the storehouse keeps {cap} of each · 💵 money
        comes from the arena, training and the story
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
      <span className="text-ink" title="The village's money">💵 {dollars(coins)}</span>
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
  if (tile.kind === "city") {
    const here = describe(tile.x, tile.y);
    const up = Math.round(heightAt(tile.x, tile.y));
    const away = Math.hypot(tile.x - (VILLAGE.x + VILLAGE.w / 2), tile.y - (VILLAGE.y + VILLAGE.h / 2));
    return (
      <div className="slot px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="grid h-[60px] w-[60px] shrink-0 place-items-center text-[38px]" aria-hidden="true">
            {here.emoji}
          </span>
          <div className="text-[16px] text-ink-dim">
            <div className="text-ink">{here.name}</div>
            {here.blurb}
            <div className="text-[14px] text-ink-faint">
              {up > 0 ? `${up} m above the sea · ` : ""}
              {away < 1000 ? `${Math.round(away / 10) * 10} m` : `${(away / 1000).toFixed(1)} km`} from the village · a piece of San Francisco: it isn&apos;t the village&apos;s to build on, but its homes are for sale.
            </div>
          </div>
        </div>
        <CityHomes key={tile.lot ?? `${tile.x},${tile.y}`} lot={tile.lot} state={state} busy={busy} onAct={onAct} />
      </div>
    );
  }
  if (tile.kind === "wild") {
    return (
      <div className="slot space-y-2 px-3 py-2">
        <div className="flex items-center gap-2">
          <TilePicture src={WILD[(tile.row * 7 + tile.col * 3) % WILD.length]} size={72} ground="#5f8a45" />
          <div className="text-[16px] text-ink-dim">
            <div className="text-ink">Wild land</div>
            Empty lots grown over with trees and brambles. When the {STAGES[village.stage].name.toLowerCase()} grows, this becomes new plots to build on and fields to make.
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

/** The map's key: each colour and what it means, with how many there are. Tap one to pick those out on the map. */
function MapKey({ cells, focus, onFocus }: { cells: MapCell[]; focus: Group | null; onFocus: (g: Group | null) => void }) {
  const counts = new Map<Group, number>();
  for (const c of cells) if (c.group) counts.set(c.group as Group, (counts.get(c.group as Group) ?? 0) + 1);
  return (
    <ul className="flex flex-wrap justify-center gap-1" aria-label="Map key">
      {(Object.keys(GROUPS) as Group[]).map((g) => {
        const n = counts.get(g) ?? 0;
        return (
          <li key={g}>
            <button
              type="button"
              aria-pressed={focus === g}
              onClick={() => onFocus(focus === g ? null : g)}
              className={`flex items-center gap-1 border-2 px-1.5 py-0.5 text-[14px] ${focus === g ? "border-black bg-panel-3 text-ink" : "border-transparent text-ink-dim"} ${n === 0 ? "opacity-50" : ""}`}
            >
              <span className="inline-block h-3 w-3 border border-black" style={{ background: GROUPS[g].color }} aria-hidden="true" />
              {GROUPS[g].name}
              {n > 0 && <span className="text-ink-faint">{n}</span>}
            </button>
          </li>
        );
      })}
      <li className="flex items-center gap-1 px-1.5 text-[14px] text-ink-faint">
        <span className="inline-block h-3 w-3 border border-black bg-[#2a3a22]" aria-hidden="true" />
        Not yet yours
      </li>
    </ul>
  );
}

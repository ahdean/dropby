"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { dollarText, dollars, unitsFor } from "@/lib/adventure/money";
import { HOME_KIND_NAME, homesOnLot, monthText, priceMonths, type SfHome } from "@/lib/adventure/sf-homes";
import { LOT_KIND_NAME, buildingsNear, lotById, ringArea } from "./city/data";
import type { Action, AdventureState } from "@/lib/adventure/state";

/** The San Francisco Chronicle's map of who owns every property in California (from county records, via Regrid): linked, not copied, as its terms forbid copying it. */
export const OWNER_MAP = "https://www.sfchronicle.com/projects/2026/ca-property-map/";

/** A link to look the owner up there (type the address into its search). */
function OwnerLink({ address }: { address: string }) {
  return (
    <a href={OWNER_MAP} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted" title={address ? `Search for ${address} on the Chronicle's map` : undefined}>
      Who owns it? ↗
    </a>
  );
}

/** Zillow Research's data page (its index is free to use with credit to Zillow). */
const ZILLOW_DATA = "https://www.zillow.com/research/data/";
/** Redfin's Data Center (its data is for non-commercial use, with credit to Redfin). */
const REDFIN_DATA = "https://www.redfin.com/news/data-center/";

/** Plain words for a zoning code's start (the Planning Code's districts). */
function zoningWords(code: string): string {
  const z = code.toUpperCase();
  const table: [RegExp, string][] = [
    [/^RH-1/, "houses, one home each"],
    [/^RH-2/, "houses, up to two homes"],
    [/^RH-3/, "houses, up to three homes"],
    [/^RM/, "apartments"],
    [/^RTO/, "homes near transit"],
    [/^RC/, "homes over shops"],
    [/^(NC|NCT|NCD|[A-Z]+ NCD|[A-Z]+ NCT)/, "shops with homes over them"],
    [/^C-3/, "downtown"],
    [/^C-2/, "shops and offices"],
    [/^(PDR|M-)/, "workshops and industry"],
    [/^P\b|^P$/, "public use"],
    [/MUR|MUG|MUO|UMU|WMUG|WMUO|SALI|SLI|RED|RSD|RCD/, "mixed: homes, workshops and offices"],
    [/DTR|TB|SB-DTR/, "downtown homes"],
  ];
  return table.find(([re]) => re.test(z))?.[1] ?? "";
}

/**
 * What's on a lot of the city that's been tapped: the lot itself (its
 * number, address, size and zoning, from the city's parcel map), the
 * building on it (its height as measured from the air), and the homes on it
 * from the Assessor's roll, joined by parcel number: to buy, or sell.
 */
export function CityHomes({ lot: lotId, state, busy, onAct }: { lot?: string; state: AdventureState; busy: boolean; onAct: (action: Action) => Promise<string | null> }) {
  const lot = lotId ? lotById(lotId) : null;
  const [homes, setHomes] = useState<SfHome[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [months, setMonths] = useState({ zillow: "", redfin: "" });
  useEffect(() => {
    let live = true;
    void priceMonths().then((m) => {
      if (live) setMonths(m);
    });
    return () => {
      live = false;
    };
  }, []);
  // (A new lot is a new component: the page keys it by the lot.)
  useEffect(() => {
    if (!lot || !lot.homes) return;
    let live = true;
    homesOnLot(lot.id, lot.tile).then((h) => {
      if (live) setHomes(h);
    });
    return () => {
      live = false;
    };
  }, [lot]);

  if (!lot) return <p className="border-t-2 border-black/20 pt-2 text-[15px] text-ink-faint">No lot here: this is a street, a beach or open ground. Tap a building or a lot to see its public record.</p>;
  const area = lot.parts.reduce((n, p) => n + Math.abs(ringArea(p)), 0);
  const buildings = buildingsNear(lot.cx, lot.cy, 400).filter((b) => b.lot === lot);
  const tallest = buildings.reduce<(typeof buildings)[number] | null>((a, b) => (!a || b.h > a.h ? b : a), null);
  const footprint = buildings.reduce((n, b) => n + Math.abs(ringArea(b.pts)), 0);
  const [block, number] = [lot.id.slice(0, lot.id.length - 3), lot.id.slice(-3)];
  const z = zoningWords(lot.zoning);
  const row = (label: string, value: string | number | null | undefined) =>
    value ? (
      <div className="flex justify-between gap-3">
        <span className="text-ink-faint">{label}</span>
        <span className="text-right text-ink">{value}</span>
      </div>
    ) : null;
  const lotFacts = (
    <div className="grid gap-x-6 text-[15px] sm:grid-cols-2">
      {row("Lot", `Block ${block}, lot ${number}`)}
      {row("Lot size", `${Math.round(area).toLocaleString()} m² (${Math.round(area * 10.764).toLocaleString()} sq ft)`)}
      {row("Zoning", lot.zoning ? `${lot.zoning}${z ? ` (${z})` : ""}` : null)}
      {row("Used for", LOT_KIND_NAME[lot.kind])}
      {row(lot.homes ? "Land value, whole lot (est.)" : "Land value (est.)", lot.land ? dollarText(lot.land) : null)}
      {/* (With homes, the owner line is with the home's record above.) */}
      {!lot.homes && (
        <div className="flex justify-between gap-3">
          <span className="text-ink-faint">Owner</span>
          <span className="text-right text-ink">
            <OwnerLink address={lot.address} />
          </span>
        </div>
      )}
      {tallest ? row("Building", `${Math.round(tallest.h)} m tall (about ${tallest.storeys} ${tallest.storeys === 1 ? "storey" : "storeys"}), ${Math.round(footprint).toLocaleString()} m² of ground`) : row("Building", "None: open ground")}
    </div>
  );
  const source = (
    <div className="space-y-1 text-[12px] text-ink-faint">
      <p>
        From the public record: the lot from San Francisco&apos;s parcel map, the building from its footprints (its height measured from the air), and the homes from the Assessor-Recorder&apos;s 2025 roll, matched to
        the lot by parcel number (DataSF). The roll leaves out owners&apos; names: &ldquo;Who owns it?&rdquo; opens the San Francisco Chronicle&apos;s property map, where you can search the address.
      </p>
      <p>
        <b>Estimated price</b>: the home&apos;s floor area times what homes like it nearby sold for a square foot since 2023 (or its price, if it sold since 2024). <b>Zillow index price</b>: what it last sold for (its
        assessed value less California&apos;s 2% a year since), times how much the{" "}
        <a href={ZILLOW_DATA} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
          Zillow Home Value Index
        </a>{" "}
        for its ZIP code has grown since{months.zillow ? ` (to ${monthText(months.zillow)})` : ""}; data from Zillow Research, for homes sold since 2000. <b>Redfin price</b>: its floor area times the median
        price a square foot that homes of its kind in its ZIP code sold for in the three months{months.redfin ? ` to ${monthText(months.redfin)}` : ""} (or the last year, if few sold), from the{" "}
        <a href={REDFIN_DATA} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
          Redfin Data Center
        </a>{" "}
        (source: Redfin, used non-commercially); none for buildings of five homes or more. <b>Land value</b>: the price less what the building would cost to
        build new, less its wear (the cost approach), at most the land&apos;s share of a home&apos;s value in its ZIP code from FHFA&apos;s land price data; condos and flats in a building get their share of the lot&apos;s
        land, priced from the houses round about.
      </p>
    </div>
  );
  if (!lot.homes)
    return (
      <div className="space-y-2 border-t-2 border-black/20 pt-2">
        <div className="text-[17px] text-ink">📍 {lot.address || "No street address on the parcel map"}</div>
        {lotFacts}
        <p className="text-[15px] text-ink-dim">No homes on the Assessor&apos;s roll here, so nothing to buy.</p>
        {source}
      </div>
    );
  if (homes === null) return <p className="border-t-2 border-black/20 pt-2 text-[15px] text-ink-faint">Looking up the public records…</p>;
  const home = homes.find((h) => h.parcel === pick) ?? homes[0];
  if (!home) return <p className="border-t-2 border-black/20 pt-2 text-[15px] text-ink-faint">Couldn&apos;t load this lot&apos;s homes just now: tap it again.</p>;
  const owned = state.homes.find((h) => h.parcel === home.parcel);
  const units = unitsFor(home.estimate);
  const act = async (action: Action) => {
    const why = await onAct(action);
    setNote(why);
  };

  return (
    <div className="space-y-2 border-t-2 border-black/20 pt-2">
      <div>
        <div className="text-[17px] text-ink">
          🏠 {home.address}
          {homes.length > 1 ? <span className="text-[14px] text-ink-faint"> · one of {homes.length} homes on this lot</span> : null}
        </div>
        <div className="text-[14px] text-ink-dim">
          {HOME_KIND_NAME[home.kind]} · {home.neighbourhood}
        </div>
      </div>
      {homes.length > 1 && (
        <select className="w-full border-2 border-black bg-panel px-1 py-1 text-[15px]" value={home.parcel} onChange={(e) => setPick(e.target.value)} aria-label="Which home on this lot">
          {homes.map((h) => (
            <option key={h.parcel} value={h.parcel}>
              {h.address} · {dollarText(h.estimate)}
              {state.homes.some((o) => o.parcel === h.parcel) ? " · yours" : ""}
            </option>
          ))}
        </select>
      )}
      <div className="grid gap-x-6 text-[15px] sm:grid-cols-2">
        <div className="flex justify-between gap-3">
          <span className="text-ink-faint">Owner</span>
          <span className="text-right text-ink">{owned ? "You two (the village)" : <OwnerLink address={home.address} />}</span>
        </div>
        {row("Built", home.built || null)}
        {row("Floor area", home.sqft ? `${home.sqft.toLocaleString()} sq ft` : null)}
        {row("Bedrooms · bathrooms", home.beds || home.baths ? `${home.beds} · ${home.baths}` : null)}
        {row("Units · storeys", home.units > 1 || home.stories > 1 ? `${home.units || 1} · ${home.stories || 1}` : null)}
        {row("Last sold", home.lastSale ? monthText(home.lastSale) : "Not since the records began")}
        {row("Assessed (2025)", dollarText(home.assessed))}
        {row("Estimated price", dollarText(home.estimate))}
        {row(`Zillow index price${home.zip ? ` (${home.zip})` : ""}`, home.zillow ? dollarText(home.zillow) : home.lastSale && home.lastSale < "2000-01" ? "Sold before 2000: no index then" : null)}
        {row(`Redfin price${home.zip ? ` (${home.zip})` : ""}`, home.redfin ? dollarText(home.redfin) : null)}
        {row(homes.length > 1 ? "Land value, its share (est.)" : "Land value (est.)", home.land ? `${dollarText(home.land)} (${Math.round((100 * home.land) / home.estimate)}% of the price)` : null)}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {owned ? (
          <Button size="sm" variant="dark" disabled={busy} onClick={() => void act({ type: "sell-home", parcel: home.parcel })}>
            Sell for {dollarText(owned.price)}
          </Button>
        ) : (
          <Button
            size="sm"
            variant="join"
            disabled={busy || state.coins < units}
            onClick={() => void act({ type: "buy-home", parcel: home.parcel, address: home.address, x: home.x, y: home.y, price: home.estimate })}
          >
            Buy for {dollarText(home.estimate)}
          </Button>
        )}
        {!owned && state.coins < units && <span className="text-[14px] text-ink-faint">You have {dollars(state.coins)}.</span>}
        {note && <span className="text-[14px] text-[#d6453a]">{note}</span>}
      </div>
      {lotFacts}
      {source}
    </div>
  );
}

/** The homes the two of them own: what each cost, and selling one back. */
export function OwnedHomes({ state, busy, onAct }: { state: AdventureState; busy: boolean; onAct: (action: Action) => Promise<string | null> }) {
  if (!state.homes.length)
    return <p className="text-[16px] text-ink-dim">🏙️ Tap any house in the city round the village to see its public record (built, size, last sale, price) and buy it with the village&apos;s money.</p>;
  const worth = state.homes.reduce((n, h) => n + h.price, 0);
  return (
    <div className="space-y-1">
      <div className="text-ink">
        🏙️ Your San Francisco homes: {state.homes.length}, worth {dollarText(worth)}
      </div>
      <ul className="space-y-1 text-[15px]">
        {state.homes.map((h) => (
          <li key={h.parcel} className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 flex-1 truncate">🏠 {h.address}</span>
            <span className="text-ink-dim">{dollarText(h.price)}</span>
            <Button size="sm" variant="dark" disabled={busy} onClick={() => void onAct({ type: "sell-home", parcel: h.parcel })}>
              Sell
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

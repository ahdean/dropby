"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { dollarText, dollars, unitsFor } from "@/lib/adventure/money";
import { HOME_KIND_NAME, homesNear, monthText, sameSpot, type SfHome } from "@/lib/adventure/sf-homes";
import type { Action, AdventureState } from "@/lib/adventure/state";

/** The public record of the home nearest a point of the city, and buying (or selling) it. */
export function CityHomes({ x, y, state, busy, onAct }: { x: number; y: number; state: AdventureState; busy: boolean; onAct: (action: Action) => Promise<string | null> }) {
  const [homes, setHomes] = useState<SfHome[] | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // (A new spot is a new component: the page keys it by the point.)
  useEffect(() => {
    let live = true;
    homesNear(x, y, 40).then((h) => {
      if (live) setHomes(h);
    });
    return () => {
      live = false;
    };
  }, [x, y]);

  if (homes === null) return <p className="text-[15px] text-ink-faint">Looking up the public records…</p>;
  if (!homes.length) return <p className="text-[15px] text-ink-faint">No homes on the public record right here: tap a street of houses.</p>;
  const spot = sameSpot(homes);
  const home = spot.find((h) => h.parcel === pick) ?? spot[0];
  // A few other addresses close by, one a spot.
  const others: SfHome[] = [];
  for (const h of homes) if (!spot.includes(h) && !others.some((o) => Math.hypot(o.x - h.x, o.y - h.y) < 3) && others.length < 4) others.push(h);
  const owned = state.homes.find((h) => h.parcel === home.parcel);
  const units = unitsFor(home.estimate);
  const act = async (action: Action) => {
    const why = await onAct(action);
    setNote(why);
  };
  const row = (label: string, value: string | number | null | undefined) =>
    value ? (
      <div className="flex justify-between gap-3">
        <span className="text-ink-faint">{label}</span>
        <span className="text-right text-ink">{value}</span>
      </div>
    ) : null;

  return (
    <div className="space-y-2 border-t-2 border-black/20 pt-2">
      <div>
        <div className="text-[17px] text-ink">
          🏠 {home.address}
          {spot.length > 1 ? <span className="text-[14px] text-ink-faint"> · one of {spot.length} homes here</span> : null}
        </div>
        <div className="text-[14px] text-ink-dim">
          {HOME_KIND_NAME[home.kind]} · {home.neighbourhood}
        </div>
      </div>
      {spot.length > 1 && (
        <select className="w-full border-2 border-black bg-panel px-1 py-1 text-[15px]" value={home.parcel} onChange={(e) => setPick(e.target.value)} aria-label="Which home here">
          {spot.map((h) => (
            <option key={h.parcel} value={h.parcel}>
              {h.address} · {dollarText(h.estimate)}
              {state.homes.some((o) => o.parcel === h.parcel) ? " · yours" : ""}
            </option>
          ))}
        </select>
      )}
      <div className="grid gap-x-6 text-[15px] sm:grid-cols-2">
        {row("Owner", owned ? "You two (the village)" : "Not on the public record")}
        {row("Built", home.built || null)}
        {row("Floor area", home.sqft ? `${home.sqft.toLocaleString()} sq ft` : null)}
        {row("Bedrooms · bathrooms", home.beds || home.baths ? `${home.beds} · ${home.baths}` : null)}
        {row("Units · storeys", home.units > 1 || home.stories > 1 ? `${home.units || 1} · ${home.stories || 1}` : null)}
        {row("Last sold", home.lastSale ? monthText(home.lastSale) : "Not since the records began")}
        {row("Assessed (2025)", dollarText(home.assessed))}
        {row("Estimated price", dollarText(home.estimate))}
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
      {others.length > 0 && (
        <div className="flex flex-wrap gap-1 text-[14px]">
          <span className="text-ink-faint">Next door:</span>
          {others.map((h) => (
            <button key={h.parcel} type="button" className="underline decoration-dotted" onClick={() => setHomes([h, ...homes.filter((o) => o !== h)])}>
              {h.address}
            </button>
          ))}
        </div>
      )}
      <p className="text-[12px] text-ink-faint">
        From the public record: the San Francisco Assessor-Recorder&apos;s 2025 roll (DataSF), which leaves out owners&apos; names. The estimate is the home&apos;s floor area times what homes like it nearby
        sold for a square foot since 2023 (or its price, if it sold since 2024). The address shown is the one on record nearest where you tapped.
      </p>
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

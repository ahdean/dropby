/**
 * San Francisco's homes, from the public record: every house, condo and
 * apartment building on the San Francisco Assessor-Recorder's 2025 secured
 * roll (DataSF), with its address, year built, floor area, rooms, last sale,
 * assessed value and an estimated price, each joined to the lot it's on
 * (by parcel number: a condo through its building's lot). Each also has a
 * second price from Zillow's Home Value Index for its ZIP code (its last
 * price carried forward), a third from Redfin's median sale price a square
 * foot for its ZIP code and kind (Redfin's Data Center: non-commercial use
 * only, with credit to Redfin), and the value of the land under it (FHFA's land
 * share for its ZIP, less where the building is worth more; a condo's share
 * of its lot's land). They're in 500 m
 * tiles under /sf-homes/ (made by scripts/sf-city.py), the same squares as
 * the lots (city/data.ts), fetched a tile at a time when someone taps the
 * city. The roll carries no owners' names, so neither does this.
 */

export type HomeKind = "house" | "condo" | "flats" | "apartments";

export interface SfHome {
  /** The Assessor's parcel number (block and lot). */
  parcel: string;
  x: number;
  y: number;
  address: string;
  kind: HomeKind;
  /** Year built (0: not on the roll). */
  built: number;
  /** Floor area, square feet (0: not on the roll). */
  sqft: number;
  beds: number;
  baths: number;
  units: number;
  stories: number;
  /** The last sale, "YYYY-MM" ("": none on the roll). */
  lastSale: string;
  /** Assessed value on the 2025 roll (land and buildings), dollars. */
  assessed: number;
  /** Estimated price now, dollars. */
  estimate: number;
  neighbourhood: string;
  /** The lot it's on (its block and lot number on the parcel map). */
  lot: string;
  /** Its ZIP code ("" if unknown). */
  zip: string;
  /** Its last price carried forward by Zillow's Home Value Index for its ZIP code and kind, dollars (0: last sold before 2000, when the index starts). */
  zillow: number;
  /** What the land under it is worth, dollars (a condo or flat: its share of the lot's). */
  land: number;
  /** Its floor area times Redfin's median sale price a square foot for its ZIP code and kind lately, dollars (0: none). */
  redfin: number;
}

export const HOME_KIND_NAME: Record<HomeKind, string> = { house: "House", condo: "Condo", flats: "Flats", apartments: "Apartment building" };
const KIND_CODE: Record<string, HomeKind> = { h: "house", c: "condo", f: "flats", a: "apartments" };

/** The record's tile size (metres). */
const TILE = 500;

type Row = [string, number, number, string, string, number, number, number, number, number, number, string, number, number, number, string, string?, number?, number?, number?];

let indexPromise: Promise<{ neighbourhoods: string[]; tiles: Set<string>; zillowMonth: string; redfinMonth: string } | null> | null = null;
const tiles = new Map<string, Promise<SfHome[]>>();

function loadIndex() {
  indexPromise ??= fetch("/sf-homes/index.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { neighbourhoods: string[]; tiles: string[]; zillowMonth?: string; redfinMonth?: string } | null) =>
      j ? { neighbourhoods: j.neighbourhoods, tiles: new Set(j.tiles), zillowMonth: j.zillowMonth ?? "", redfinMonth: j.redfinMonth ?? "" } : null,
    )
    .catch(() => null);
  return indexPromise;
}

async function loadTile(key: string): Promise<SfHome[]> {
  const index = await loadIndex();
  if (!index || !index.tiles.has(key)) return [];
  let p = tiles.get(key);
  if (!p) {
    p = fetch(`/sf-homes/${key}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<Row[]>) : []))
      .then((rows) => rows.map((v) => homeOf(v, index.neighbourhoods)))
      .catch(() => {
        tiles.delete(key);
        return [];
      });
    tiles.set(key, p);
  }
  return p;
}

export function homeOf(v: Row, neighbourhoods: string[]): SfHome {
  const [parcel, x, y, address, kind, built, sqft, beds, baths, units, stories, lastSale, assessed, estimate, n, lot, zip, zillow, land, redfin] = v;
  return {
    parcel,
    x,
    y,
    address,
    kind: KIND_CODE[kind] ?? "house",
    built,
    sqft,
    beds,
    baths,
    units,
    stories,
    lastSale,
    assessed,
    estimate,
    neighbourhood: neighbourhoods[n] ?? "",
    lot: lot ?? "",
    zip: zip ?? "",
    zillow: zillow ?? 0,
    land: land ?? 0,
    redfin: redfin ?? 0,
  };
}

/** The months Zillow's index and Redfin's prices run to ("YYYY-MM"; "" if unknown). */
export async function priceMonths(): Promise<{ zillow: string; redfin: string }> {
  const i = await loadIndex();
  return { zillow: i?.zillowMonth ?? "", redfin: i?.redfinMonth ?? "" };
}

/** The homes on a lot (its block and lot number), from the tile its lot is in ("tx_ty"), in address order. */
export async function homesOnLot(lot: string, tile: string): Promise<SfHome[]> {
  return (await loadTile(tile)).filter((h) => h.lot === lot);
}

/** The homes within `r` metres of a point of the map, nearest first. */
export async function homesNear(x: number, y: number, r = 40): Promise<SfHome[]> {
  const keys = new Set<string>();
  for (const dx of [-r, 0, r]) for (const dy of [-r, 0, r]) keys.add(`${Math.floor((x + dx) / TILE)}_${Math.floor((y + dy) / TILE)}`);
  const all = (await Promise.all([...keys].map(loadTile))).flat();
  return all
    .map((h) => ({ h, d: Math.hypot(h.x - x, h.y - y) }))
    .filter((o) => o.d <= r)
    .sort((a, b) => a.d - b.d)
    .map((o) => o.h);
}

/** The homes at the same spot as the nearest one (a building's condos share a point), nearest first. */
export function sameSpot(homes: SfHome[]): SfHome[] {
  const first = homes[0];
  return first ? homes.filter((h) => Math.hypot(h.x - first.x, h.y - first.y) < 3) : [];
}

/** "March 2019" from "2019-03". */
export function monthText(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (!y || !m) return "";
  return `${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`;
}

/**
 * Upcoming events near home (concerts, games, shows) from Ticketmaster and
 * SeatGeek, as ideas. The searches run on the server
 * (app/(app)/event-search-actions.ts) so the keys stay secret; this file
 * holds the parts that need no network: the request addresses and reading
 * the answers into one shape.
 */
import { SAN_FRANCISCO, distanceKm, type LatLng } from "./places-search";
import { addDays, diffDays, todayKey, zonedToUtc } from "./time";

export type EventSource = "ticketmaster" | "seatgeek" | "funcheap" | "dothebay";

export interface FoundEvent {
  /** Unique across sources. */
  id: string;
  source: EventSource;
  title: string;
  /** When it starts (UTC, ISO 8601). */
  startIso: string;
  venue: string | null;
  /** The venue's street address and city, when known. */
  address: string | null;
  location: LatLng | null;
  /** Where to read more and buy tickets. */
  url: string;
  /** Concert, Sports, Comedy, Theatre…, in words. */
  category: string | null;
  /** "Free" or "$18", when the listing says. */
  price?: string | null;
}

/** How far around home to look, in miles. */
export const EVENT_RADIUS_MILES = 15;

/** "2026-12-04T03:30:00Z": both services want whole seconds. */
function seconds(iso: string): string {
  return new Date(iso).toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function ticketmasterUrl(base: string, key: string, near: LatLng, fromIso: string, toIso: string): string {
  const params = new URLSearchParams({
    apikey: key,
    latlong: `${near.lat.toFixed(4)},${near.lng.toFixed(4)}`,
    radius: String(EVENT_RADIUS_MILES),
    unit: "miles",
    startDateTime: seconds(fromIso),
    endDateTime: seconds(toIso),
    size: "60",
    sort: "date,asc",
  });
  return `${base}/discovery/v2/events.json?${params}`;
}

export function seatgeekUrl(base: string, clientId: string, near: LatLng, fromIso: string, toIso: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    lat: near.lat.toFixed(4),
    lon: near.lng.toFixed(4),
    range: `${EVENT_RADIUS_MILES}mi`,
    "datetime_utc.gte": seconds(fromIso).replace("Z", ""),
    "datetime_utc.lte": seconds(toIso).replace("Z", ""),
    per_page: "60",
    sort: "datetime_utc.asc",
  });
  return `${base}/2/events?${params}`;
}

type Json = Record<string, unknown>;
const str = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value.trim() : null);
/** A web address (http or https) from a listing, or null: links to anything else are never shown. */
export function webUrl(value: unknown): string | null {
  const text = str(value);
  if (!text) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
const latLng = (lat: unknown, lng: unknown): LatLng | null => {
  const a = Number(lat);
  const b = Number(lng);
  return Number.isFinite(a) && Number.isFinite(b) && (a !== 0 || b !== 0) ? { lat: a, lng: b } : null;
};
const titleCase = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).replace(/_/g, " ");

// ---------------------------------------------------------------------------
// Shows never suggested
// ---------------------------------------------------------------------------

/**
 * Shen Yun, however a listing spells it: "Shen Yun 2027", "ShenYun", "SHEN-YUN",
 * "shen%20yun" in a link, or 神韵 / 神韻. Add to this to leave out another show.
 */
const LEFT_OUT = /(?<![a-z])shen(?:yun|(?:[\s._+-]|%20)+yun(?![a-z]))|神[韵韻]/i;

/** The names in a list of performers, acts or organizers (or in just one of them). */
function namesIn(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value]).flatMap((item) => {
    if (typeof item === "string") return [item];
    const one = (item ?? {}) as Json;
    return [str(one.name), str(one.title), str(one.slug)].filter((name) => name !== null);
  });
}

/**
 * Is this a show wheet never suggests? Every service's reader asks, with the
 * listing's title, links and performers, so a date sold under another title
 * ("China Before Communism") is left out too.
 */
export function neverSuggested(...listing: unknown[]): boolean {
  return listing.flatMap(namesIn).some((text) => LEFT_OUT.test(decodeEntities(text).normalize("NFD").replace(/\p{M}/gu, "")));
}

/** Events in a Ticketmaster Discovery answer: ones with a set start time that haven't been cancelled. */
export function parseTicketmaster(json: unknown): FoundEvent[] {
  const list = ((json as Json | null)?._embedded as Json | undefined)?.events;
  if (!Array.isArray(list)) return [];
  const events: FoundEvent[] = [];
  for (const raw of list as Json[]) {
    const dates = raw?.dates as Json | undefined;
    const start = dates?.start as Json | undefined;
    const startIso = str(start?.dateTime);
    const status = str((dates?.status as Json | undefined)?.code);
    const id = str(raw?.id);
    const title = str(raw?.name);
    const url = webUrl(raw?.url);
    if (!id || !title || !url || !startIso || start?.timeTBA === true || status === "cancelled") continue;
    if (neverSuggested(title, url, (raw._embedded as Json | undefined)?.attractions)) continue;
    const venue = (((raw._embedded as Json | undefined)?.venues as Json[] | undefined) ?? [])[0];
    const classification = ((raw.classifications as Json[] | undefined) ?? [])[0];
    const segment = str((classification?.segment as Json | undefined)?.name);
    const genre = str((classification?.genre as Json | undefined)?.name);
    const line1 = str((venue?.address as Json | undefined)?.line1);
    const city = str((venue?.city as Json | undefined)?.name);
    const location = venue?.location as Json | undefined;
    events.push({
      id: `tm:${id}`,
      source: "ticketmaster",
      title,
      startIso: new Date(startIso).toISOString(),
      venue: str(venue?.name),
      address: [line1, city].filter(Boolean).join(", ") || null,
      location: location ? latLng(location.latitude, location.longitude) : null,
      url,
      // "Comedy" (a genre of Arts & Theatre) says more than the segment does.
      category: genre && genre !== "Undefined" && genre !== "Miscellaneous" ? genre : segment === "Music" ? "Concert" : segment,
    });
  }
  return events;
}

/** SeatGeek's event types, in words. */
const SEATGEEK_TYPES: Record<string, string> = {
  concert: "Concert",
  music_festival: "Festival",
  nba: "Basketball",
  ncaa_basketball: "Basketball",
  wnba: "Basketball",
  mlb: "Baseball",
  nfl: "Football",
  ncaa_football: "Football",
  nhl: "Hockey",
  mls: "Soccer",
  soccer: "Soccer",
  theater: "Theatre",
  broadway_tickets_national: "Theatre",
  classical: "Classical",
  comedy: "Comedy",
  family: "Family",
  dance_performance_tour: "Dance",
};

/** Events in a SeatGeek answer: ones with a set start time. */
export function parseSeatGeek(json: unknown): FoundEvent[] {
  const list = (json as Json | null)?.events;
  if (!Array.isArray(list)) return [];
  const events: FoundEvent[] = [];
  for (const raw of list as Json[]) {
    const id = raw?.id;
    const title = str(raw?.title);
    const url = webUrl(raw?.url);
    const when = str(raw?.datetime_utc);
    if ((typeof id !== "number" && typeof id !== "string") || !title || !url || !when || raw.time_tbd === true || raw.datetime_tbd === true) continue;
    if (neverSuggested(title, raw.short_title, url, raw.performers)) continue;
    const venue = raw.venue as Json | undefined;
    const location = venue?.location as Json | undefined;
    const type = str(raw.type);
    events.push({
      id: `sg:${id}`,
      source: "seatgeek",
      title,
      startIso: new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(when) ? when : `${when}Z`).toISOString(),
      venue: str(venue?.name),
      address: [str(venue?.address), str(venue?.city)].filter(Boolean).join(", ") || null,
      location: location ? latLng(location.lat, location.lon) : null,
      url,
      category: type ? (SEATGEEK_TYPES[type] ?? titleCase(type)) : null,
    });
  }
  return events;
}

/** Comparing names: "The Warriors vs. Lakers" ≈ "warriors vs lakers". */
function nameKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/^the\s+/, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** All the events in date order, each once (the same show listed by both services is kept once). */
export function mergeEvents(...lists: FoundEvent[][]): FoundEvent[] {
  const seen = new Map<string, FoundEvent>();
  for (const event of lists.flat()) {
    const key = `${nameKey(event.title)}|${event.startIso.slice(0, 13)}`;
    if (!seen.has(key)) seen.set(key, event);
  }
  return [...seen.values()].sort((a, b) => a.startIso.localeCompare(b.startIso) || a.title.localeCompare(b.title));
}

/** An icon for an event, from its category. */
export function eventIcon(category: string | null): string {
  const c = (category ?? "").toLowerCase();
  if (/comedy/.test(c)) return "🎭";
  if (/theat|musical|opera|ballet|dance|classical|broadway|arts/.test(c)) return "🎭";
  if (/sport|basketball|baseball|football|hockey|soccer|nba|mlb|nfl|nhl|mls|wrestling|boxing|tennis|racing/.test(c)) return "🏟️";
  if (/film|movie/.test(c)) return "🍿";
  if (/family|kids|fair|festival/.test(c)) return "🎡";
  if (/market/.test(c)) return "🛍️";
  if (/arts|museum|gallery/.test(c)) return "🖼️";
  if (/outdoors/.test(c)) return "🌳";
  if (/concert|music|rock|pop|jazz|hip|rap|country|electronic|r&b|alternative|metal|folk|indie|latin|reggae|blues/.test(c)) return "🎸";
  return "🎟️";
}

/** How long to block out for an event (the services don't say): 3 hours. */
export const EVENT_MINUTES = 180;

export const SOURCE_NAMES: Record<EventSource, string> = {
  ticketmaster: "Ticketmaster",
  seatgeek: "SeatGeek",
  funcheap: "Funcheap SF",
  dothebay: "DoTheBay",
};

// ---------------------------------------------------------------------------
// Local San Francisco calendars: Funcheap SF and DoTheBay
// ---------------------------------------------------------------------------
// Neither has an official API, so wheet reads the same public day pages people
// see (both sites' robots.txt allow it): Funcheap's day pages carry each event
// as standard schema.org "Event" data; DoTheBay serves a JSON version of each
// day's listing. Both cover the Bay Area, so only places within reach of San
// Francisco are kept, and only for someone whose Home is around San Francisco.

/** Is home around San Francisco (where the local calendars are useful)? */
export function nearSanFrancisco(near: LatLng): boolean {
  return distanceKm(near, SAN_FRANCISCO) <= 30;
}

/** Cities close enough to San Francisco to suggest (for listings with an address but no map spot). */
const NEARBY_CITIES = [
  "San Francisco",
  "Oakland",
  "Berkeley",
  "Emeryville",
  "Alameda",
  "Albany",
  "Piedmont",
  "Sausalito",
  "Mill Valley",
  "Tiburon",
  "Daly City",
  "Brisbane",
  "South San Francisco",
  "Pacifica",
];

/** Could someone in San Francisco get there? By its map spot if known, otherwise by the city in its address. */
export function withinReach(event: Pick<FoundEvent, "location" | "address" | "title">, near: LatLng): boolean {
  if (event.location) return distanceKm(near, event.location) <= EVENT_RADIUS_MILES * 1.609;
  const address = (event.address ?? "").toLowerCase();
  if (address) return NEARBY_CITIES.some((city) => address.includes(city.toLowerCase()));
  // No address at all: only if the title says it's in SF.
  return /\((SF|San Francisco)\)|\bSF\b/.test(event.title);
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
};

/** Text with HTML character codes turned back into characters ("&#8220;Hi&#8221; &amp; bye" → "“Hi” & bye"). */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, code: string) => {
    if (code.startsWith("#")) {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : whole;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? whole;
  });
}

function priceText(value: unknown): string | null {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return null;
  return n === 0 ? "Free" : `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
}

/** The day in the form both sites' addresses use: 2026-12-05 → "2026/12/05". */
export function dayPath(dayKey: string): string {
  return dayKey.split("-").join("/");
}

const LD_JSON = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;

/** Every schema.org Event in a page's structured data (inside @graph lists, arrays and so on). */
function structuredEvents(html: string): Json[] {
  const found: Json[] = [];
  const walk = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      const n = node as Json;
      const type = n["@type"];
      if (type === "Event" || (Array.isArray(type) && type.includes("Event")) || (typeof type === "string" && type.endsWith("Event"))) found.push(n);
      if (n["@graph"]) walk(n["@graph"]);
    }
  };
  for (const match of html.matchAll(LD_JSON)) {
    try {
      walk(JSON.parse(match[1]));
    } catch {
      // A block that isn't valid JSON: skip it.
    }
  }
  return found;
}

/** A kind of event guessed from its name, for listings that don't say ("Free Comedy Night" → "Comedy"). */
export function categoryFromTitle(title: string): string | null {
  if (/comedy|stand-?up|improv/i.test(title)) return "Comedy";
  if (/concert|orchestra|symphony|jazz|\bdj\b|live music|band|choir|chorale/i.test(title)) return "Concert";
  if (/theat|musical|\bplay\b|ballet|nutcracker|opera|drag/i.test(title)) return "Theatre";
  if (/film|movie|cinema|screening/i.test(title)) return "Film";
  if (/market|fair|bazaar|flea|sale|pop-?up|mercantile/i.test(title)) return "Market";
  if (/museum|gallery|exhibit|art walk|open studios/i.test(title)) return "Arts";
  if (/festival|fest\b|parade|lights|tree lighting/i.test(title)) return "Festival";
  if (/hike|walk|run\b|yoga|bike/i.test(title)) return "Outdoors";
  return null;
}

/** The events on one of Funcheap SF's day pages (sf.funcheap.com/2026/12/05/). */
export function parseFuncheapDay(html: string): FoundEvent[] {
  const events: FoundEvent[] = [];
  for (const raw of structuredEvents(html)) {
    const url = webUrl(raw.url);
    const name = str(raw.name);
    const start = str(raw.startDate);
    if (!url || !name || !start || Number.isNaN(Date.parse(start))) continue;
    if (/Cancelled|Postponed/i.test(String(raw.eventStatus ?? ""))) continue;
    if (neverSuggested(name, url, raw.performer, raw.organizer)) continue;
    const place = raw.location as Json | undefined;
    const offers = (Array.isArray(raw.offers) ? raw.offers[0] : raw.offers) as Json | undefined;
    const venue = str(place?.name);
    const address = str(place?.address);
    events.push({
      id: `fc:${url}`,
      source: "funcheap",
      title: decodeEntities(name),
      startIso: new Date(start).toISOString(),
      venue: venue ? decodeEntities(venue) : null,
      address: address ? decodeEntities(address) : null,
      location: null,
      url,
      category: categoryFromTitle(decodeEntities(name)),
      price: priceText(offers?.price),
    });
  }
  return events;
}

/** DoTheBay's categories, in the words wheet uses ("Arts & Family" → "Family"). */
function dothebayCategory(category: string | null): string | null {
  if (!category) return null;
  if (/music/i.test(category)) return "Concert";
  if (/comedy/i.test(category)) return "Comedy";
  if (/theat|performing/i.test(category)) return "Theatre";
  if (/film/i.test(category)) return "Film";
  if (/family/i.test(category)) return "Family";
  if (/sport/i.test(category)) return "Sports";
  return category;
}

/**
 * The events in DoTheBay's JSON for one day (dothebay.com/events/2026/12/05.json),
 * keeping only ones on that day (long-running exhibits listed under every
 * day are left out). Times are San Francisco's.
 */
export function parseDoTheBayDay(json: unknown, dayKey: string): FoundEvent[] {
  const list = (json as Json | null)?.events;
  if (!Array.isArray(list)) return [];
  const events: FoundEvent[] = [];
  for (const raw of list as Json[]) {
    const id = raw?.id;
    const title = str(raw?.title);
    const permalink = str(raw?.permalink);
    // The day it's on, and its local clock time. (For a weekly event the "tz adjusted" time is the
    // series' first date, so the date comes from begin_date and the clock time from begin_time,
    // whose own offset is not San Francisco's.)
    const clock = /T(\d{2}):(\d{2})/.exec(str(raw?.begin_time) ?? str(raw?.tz_adjusted_begin_date) ?? "");
    if ((typeof id !== "number" && typeof id !== "string") || !title || !permalink || !clock || raw.is_ongoing === true) continue;
    if (str(raw.begin_date) !== dayKey) continue;
    if (neverSuggested(title, permalink, raw.presented_by, raw.artists, raw.buy_url)) continue;
    const start = zonedToUtc(dayKey, Number(clock[1]) * 60 + Number(clock[2]), "America/Los_Angeles");
    const venue = raw.venue as Json | undefined;
    events.push({
      id: `dtb:${id}`,
      source: "dothebay",
      title: decodeEntities(title),
      startIso: new Date(start).toISOString(),
      venue: str(venue?.title),
      address: str(venue?.full_address) ?? ([str(venue?.address), str(venue?.city)].filter(Boolean).join(", ") || null),
      location: venue ? latLng(venue.latitude, venue.longitude) : null,
      url: `https://dothebay.com${permalink.startsWith("/") ? "" : "/"}${permalink}`,
      category: dothebayCategory(str(raw.category)),
      price: raw.is_free === true ? "Free" : null,
    });
  }
  return events;
}


// ---------------------------------------------------------------------------
// Which days to ask the local calendars for
// ---------------------------------------------------------------------------

/** The local calendars (DoTheBay, Funcheap SF) are San Francisco's, so their days are San Francisco's. */
export const LOCAL_ZONE = "America/Los_Angeles";
/** At most this many days are asked for in one search (each day is a page on each site). */
export const LOCAL_MAX_DAYS = 14;

/**
 * The San Francisco days a search covers, from its start (or now, if that
 * has passed) to its end, at most LOCAL_MAX_DAYS of them. A search for one
 * stretch of free time (a few hours on one day, even weeks ahead) is just
 * that day.
 */
export function localDays(fromIso: string, untilIso: string, now: Date = new Date()): string[] {
  const start = new Date(Math.max(now.getTime(), new Date(fromIso).getTime()));
  const end = new Date(untilIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return [];
  const first = todayKey(LOCAL_ZONE, start);
  const last = todayKey(LOCAL_ZONE, end);
  const count = Math.min(LOCAL_MAX_DAYS, diffDays(first, last) + 1);
  return Array.from({ length: count }, (_, i) => addDays(first, i));
}

/** How many events a day to keep from each local calendar: all of a short search's, the top few of a long one's. */
export function localPerDay(days: number): number {
  return days <= 2 ? 60 : 10;
}

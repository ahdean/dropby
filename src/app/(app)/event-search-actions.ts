"use server";

import {
  dayPath,
  localDays,
  localPerDay,
  mergeEvents,
  nearSanFrancisco,
  parseDoTheBayDay,
  parseFuncheapDay,
  parseSeatGeek,
  parseTicketmaster,
  seatgeekUrl,
  ticketmasterUrl,
  withinReach,
  type EventSource,
  type FoundEvent,
} from "@/lib/events-search";
import type { LatLng } from "@/lib/places-search";
import { parseMovies, tmdbRequest } from "@/lib/movies";
import { createSupabaseServer } from "@/lib/supabase/server";
import { todayKey } from "@/lib/time";

/**
 * Upcoming events near a spot, searched together on the server:
 * - Ticketmaster and SeatGeek, when they have a key in Vercel
 *   (TICKETMASTER_API_KEY, SEATGEEK_CLIENT_ID), which stays secret here;
 * - Funcheap SF and DoTheBay (no key; their public day pages), for a Home
 *   around San Francisco. Each day's page is fetched at most once an hour
 *   (Next's fetch cache), however many people search.
 * Only for someone signed in.
 */

export type EventSearchResult =
  | { ok: true; events: FoundEvent[]; sources: EventSource[]; failed: EventSource[] }
  | { ok: false; reason: "not-set-up" | "signed-out" };

const env = (name: string) => process.env[name]?.trim() || null;

/** How many of a local calendar's day pages are asked for at once (they are kept for an hour). */
const LOCAL_AT_ONCE = 4;
/** The local calendars are San Francisco's, so their days are San Francisco's. */
const SF_ZONE = "America/Los_Angeles";
const USER_AGENT = "Mozilla/5.0 (compatible; wheet-events/1.0)";

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store", headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`answered ${response.status}`);
  return response.json();
}

/** A local calendar's page, kept for an hour so the sites are asked rarely. */
async function getCached(url: string, accept: string): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(8000),
    headers: { accept, "user-agent": USER_AGENT },
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error(`answered ${response.status}`);
  return response.text();
}

/**
 * One local calendar over the days searched (just one day for a stretch of
 * free time, up to two weeks otherwise): each day's events within reach
 * that start in the search, all of them for a day or two, the top few a day
 * for longer. The day pages are asked for a few at a time. Fails only if
 * every day failed.
 */
async function localCalendar(dayEvents: (dayKey: string) => Promise<FoundEvent[]>, near: LatLng, fromIso: string, untilIso: string): Promise<FoundEvent[]> {
  const days = localDays(fromIso, untilIso);
  if (days.length === 0) return [];
  const settled: PromiseSettledResult<FoundEvent[]>[] = [];
  for (let i = 0; i < days.length; i += LOCAL_AT_ONCE) {
    settled.push(...(await Promise.allSettled(days.slice(i, i + LOCAL_AT_ONCE).map(dayEvents))));
  }
  if (settled.every((s) => s.status === "rejected")) throw new Error("every day failed");
  const start = new Date(Math.max(Date.now(), new Date(fromIso).getTime())).toISOString();
  const perDay = localPerDay(days.length);
  return settled.flatMap((s) =>
    s.status === "fulfilled" ? s.value.filter((e) => e.startIso >= start && e.startIso <= untilIso && withinReach(e, near)).slice(0, perDay) : [],
  );
}

export async function searchEvents(input: { near: LatLng; fromIso: string; toIso: string }): Promise<EventSearchResult> {
  const near = input?.near;
  const from = new Date(input?.fromIso);
  const to = new Date(input?.toIso);
  if (!near || !Number.isFinite(near.lat) || !Number.isFinite(near.lng) || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return { ok: true, events: [], sources: [], failed: [] };
  }
  const ticketmasterKey = env("TICKETMASTER_API_KEY");
  const seatgeekId = env("SEATGEEK_CLIENT_ID");
  const local = nearSanFrancisco(near);
  if (!ticketmasterKey && !seatgeekId && !local) return { ok: false, reason: "not-set-up" };

  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, reason: "signed-out" };

  // At most a month ahead.
  const until = new Date(Math.min(to.getTime(), from.getTime() + 31 * 24 * 3600_000)).toISOString();

  // In order of preference: when two list the same show, the first is kept.
  const jobs: { source: EventSource; run: () => Promise<FoundEvent[]> }[] = [];
  if (ticketmasterKey) {
    const base = (env("TICKETMASTER_API_BASE") ?? "https://app.ticketmaster.com").replace(/\/$/, "");
    jobs.push({ source: "ticketmaster", run: async () => parseTicketmaster(await getJson(ticketmasterUrl(base, ticketmasterKey, near, from.toISOString(), until))) });
  }
  if (seatgeekId) {
    const base = (env("SEATGEEK_API_BASE") ?? "https://api.seatgeek.com").replace(/\/$/, "");
    jobs.push({ source: "seatgeek", run: async () => parseSeatGeek(await getJson(seatgeekUrl(base, seatgeekId, near, from.toISOString(), until))) });
  }
  if (local) {
    const dothebay = (env("DOTHEBAY_BASE") ?? "https://dothebay.com").replace(/\/$/, "");
    const funcheap = (env("FUNCHEAP_BASE") ?? "https://sf.funcheap.com").replace(/\/$/, "");
    jobs.push({
      source: "dothebay",
      run: () =>
        localCalendar(
          async (day) => parseDoTheBayDay(JSON.parse(await getCached(`${dothebay}/events/${dayPath(day)}.json`, "application/json")), day),
          near,
          from.toISOString(),
          until,
        ),
    });
    jobs.push({
      source: "funcheap",
      run: () => localCalendar(async (day) => parseFuncheapDay(await getCached(`${funcheap}/${dayPath(day)}/`, "text/html")), near, from.toISOString(), until),
    });
  }

  const settled = await Promise.allSettled(jobs.map((job) => job.run()));
  const lists: FoundEvent[][] = [];
  const failed: EventSource[] = [];
  settled.forEach((outcome, index) => {
    if (outcome.status === "fulfilled") lists.push(outcome.value);
    else failed.push(jobs[index].source);
  });
  return { ok: true, events: mergeEvents(...lists), sources: jobs.map((j) => j.source), failed };
}

export interface ServiceStatus {
  name: string;
  state: "ok" | "off" | "error";
  detail: string;
}

/** Are the events services working? A small request to each, for the Profile page's "Check services". */
export async function checkEventServices(): Promise<ServiceStatus[]> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return [{ name: "Events", state: "error", detail: "Sign in again." }];

  const now = new Date();
  const week = new Date(now.getTime() + 7 * 24 * 3600_000).toISOString();
  const sf = { lat: 37.7749, lng: -122.4194 };
  const today = todayKey(SF_ZONE);
  const describe = (error: unknown) => (error instanceof Error ? error.message : "couldn't be reached");

  const check = async (name: string, key: string | null, missing: string, run: () => Promise<number>): Promise<ServiceStatus> => {
    if (key === null) return { name, state: "off", detail: missing };
    try {
      const count = await run();
      return { name, state: "ok", detail: `Working: ${count} event${count === 1 ? "" : "s"} found near San Francisco.` };
    } catch (error) {
      return { name, state: "error", detail: `Not working: ${describe(error)}.` };
    }
  };

  const ticketmasterKey = env("TICKETMASTER_API_KEY");
  const seatgeekId = env("SEATGEEK_CLIENT_ID");
  return Promise.all([
    check("Ticketmaster", ticketmasterKey, "No TICKETMASTER_API_KEY in Vercel yet.", async () => {
      const base = (env("TICKETMASTER_API_BASE") ?? "https://app.ticketmaster.com").replace(/\/$/, "");
      return parseTicketmaster(await getJsonExplained(ticketmasterUrl(base, ticketmasterKey!, sf, now.toISOString(), week))).length;
    }),
    check("SeatGeek", seatgeekId, "No SEATGEEK_CLIENT_ID in Vercel yet.", async () => {
      const base = (env("SEATGEEK_API_BASE") ?? "https://api.seatgeek.com").replace(/\/$/, "");
      return parseSeatGeek(await getJsonExplained(seatgeekUrl(base, seatgeekId!, sf, now.toISOString(), week))).length;
    }),
    check("DoTheBay", "", "", async () => {
      const base = (env("DOTHEBAY_BASE") ?? "https://dothebay.com").replace(/\/$/, "");
      return parseDoTheBayDay(JSON.parse(await getCached(`${base}/events/${dayPath(today)}.json`, "application/json")), today).length;
    }),
    check("Funcheap SF", "", "", async () => {
      const base = (env("FUNCHEAP_BASE") ?? "https://sf.funcheap.com").replace(/\/$/, "");
      return parseFuncheapDay(await getCached(`${base}/${dayPath(today)}/`, "text/html")).length;
    }),
    // Movies (TMDB): how many are in theaters now.
    (async (): Promise<ServiceStatus> => {
      const key = env("TMDB_API_KEY");
      if (!key) return { name: "Movies (TMDB)", state: "off", detail: "No TMDB_API_KEY in Vercel yet." };
      try {
        const base = env("TMDB_API_BASE") ?? "https://api.themoviedb.org/3";
        const { url, headers } = tmdbRequest(base, key, "/movie/now_playing", { language: "en-US", page: "1", region: (env("TMDB_REGION") ?? "US").toUpperCase().slice(0, 2) });
        const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000), cache: "no-store" });
        const body: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const said = (body as { status_message?: string } | null)?.status_message;
          throw new Error(said ? `TMDB said "${said}" (${response.status})` : `TMDB answered ${response.status}`);
        }
        const count = parseMovies(body).length;
        return { name: "Movies (TMDB)", state: "ok", detail: `Working: ${count} movie${count === 1 ? "" : "s"} in theaters now.` };
      } catch (error) {
        return { name: "Movies (TMDB)", state: "error", detail: `Not working: ${describe(error)}.` };
      }
    })(),
  ]);
}

/** Like getJson, but a refusal says what the service said (a wrong key, say). */
async function getJsonExplained(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000), cache: "no-store", headers: { accept: "application/json" } });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const b = body as { fault?: { faultstring?: string }; message?: string; errors?: { detail?: string }[] } | null;
    const said = b?.fault?.faultstring ?? b?.message ?? b?.errors?.[0]?.detail;
    throw new Error(said ? `the service said "${said}" (${response.status})` : `the service answered ${response.status}`);
  }
  return body;
}

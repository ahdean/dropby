"use server";

import {
  dayPath,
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
import { createSupabaseServer } from "@/lib/supabase/server";
import { addDays, todayKey } from "@/lib/time";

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

/** The local calendars: how many days ahead, and how many events a day from each. */
const LOCAL_DAYS = 7;
const LOCAL_PER_DAY = 10;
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

/** One local calendar over the coming days: each day's events within reach, the day's top few. Fails only if every day failed. */
async function localCalendar(dayEvents: (dayKey: string) => Promise<FoundEvent[]>, near: LatLng, untilIso: string): Promise<FoundEvent[]> {
  const today = todayKey(SF_ZONE);
  const days = Array.from({ length: LOCAL_DAYS }, (_, i) => addDays(today, i));
  const settled = await Promise.allSettled(days.map(dayEvents));
  if (settled.every((s) => s.status === "rejected")) throw new Error("every day failed");
  const now = new Date().toISOString();
  return settled.flatMap((s) =>
    s.status === "fulfilled" ? s.value.filter((e) => e.startIso >= now && e.startIso <= untilIso && withinReach(e, near)).slice(0, LOCAL_PER_DAY) : [],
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
          until,
        ),
    });
    jobs.push({
      source: "funcheap",
      run: () => localCalendar(async (day) => parseFuncheapDay(await getCached(`${funcheap}/${dayPath(day)}/`, "text/html")), near, until),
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

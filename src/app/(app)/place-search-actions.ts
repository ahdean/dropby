"use server";

import { PLACE_FIELDS, coordsFromMapsLink, parsePlaces, textSearchBody, type FoundPlace, type LatLng } from "@/lib/places-search";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Place suggestions from Google Places, run here on the server so the API key
 * (GOOGLE_MAPS_API_KEY, set in Vercel) never reaches a browser. Only someone
 * signed in can search, which keeps strangers from spending the key.
 *
 * Google charges for searches beyond a free allowance each month, so wheet
 * counts every search in the database and stops at a monthly limit
 * (GOOGLE_PLACES_MONTHLY_LIMIT, 900 unless set: inside Google's 1,000 free
 * "Text Search Enterprise" requests). If the count can't be checked, it
 * doesn't search: no surprise bill either way.
 *
 * Results are not stored anywhere (Google's terms don't allow keeping them);
 * each browser keeps them in memory while the page is open.
 */

export type PlaceSearchResult =
  | { ok: true; places: FoundPlace[] }
  | { ok: false; reason: "not-set-up" | "signed-out" | "failed" | "limit" | "cap-not-set-up"; message?: string };

function apiKey(): string | null {
  return process.env.GOOGLE_MAPS_API_KEY?.trim() || null;
}

/** Google's address, unless a test points it elsewhere. */
function apiBase(): string {
  return (process.env.GOOGLE_PLACES_API_BASE?.trim() || "https://places.googleapis.com").replace(/\/$/, "");
}

/** How many Google searches wheet makes in a month, at most. */
function monthlyLimit(): number {
  const set = Number(process.env.GOOGLE_PLACES_MONTHLY_LIMIT);
  return process.env.GOOGLE_PLACES_MONTHLY_LIMIT?.trim() && Number.isFinite(set) && set >= 0 ? Math.floor(set) : 900;
}

/** The signed-in person's database connection, or null when signed out. */
async function signedInClient() {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ? supabase : null;
}

/** Count one search against this month's limit. */
async function allowSearch(supabase: NonNullable<Awaited<ReturnType<typeof signedInClient>>>): Promise<"ok" | "limit" | "cap-not-set-up"> {
  const { data, error } = await supabase.rpc("use_service", { _service: "google_places", _limit: monthlyLimit() });
  if (error) return "cap-not-set-up";
  return data === true ? "ok" : "limit";
}

function cleanLatLng(value: unknown): LatLng | null {
  const v = value as LatLng | null;
  if (!v || typeof v.lat !== "number" || typeof v.lng !== "number") return null;
  return Number.isFinite(v.lat) && Number.isFinite(v.lng) && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180 ? { lat: v.lat, lng: v.lng } : null;
}

/** Google's own words for what went wrong, when it says. */
function googleMessage(json: unknown, status: number): string {
  const message = (json as { error?: { message?: string } } | null)?.error?.message;
  return message ? `Google said: ${message}` : `Google answered ${status}.`;
}

/** One Places "Text Search" request (no limit checking: callers do that). Not exported: every export here can be called from a browser. */
async function rawTextSearch(query: string, near: LatLng | null, fields: string, max: number) {
  const key = apiKey();
  if (!key) return { ok: false as const, reason: "not-set-up" as const };
  try {
    const response = await fetch(`${apiBase()}/v1/places:searchText`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": key, "x-goog-fieldmask": fields },
      body: JSON.stringify(textSearchBody(query, near, max)),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) return { ok: false as const, reason: "failed" as const, message: googleMessage(json, response.status) };
    return { ok: true as const, json };
  } catch {
    return { ok: false as const, reason: "failed" as const, message: "Couldn't reach Google. Try again in a moment." };
  }
}

/** Places for something to do ("brunch", "bowling alley"), close to `near` first. */
export async function searchPlaces(input: { query: string; near: LatLng | null }): Promise<PlaceSearchResult> {
  const query = typeof input?.query === "string" ? input.query.replace(/\s+/g, " ").trim().slice(0, 100) : "";
  if (!query) return { ok: true, places: [] };
  if (!apiKey()) return { ok: false, reason: "not-set-up" };
  const supabase = await signedInClient();
  if (!supabase) return { ok: false, reason: "signed-out" };
  const allowed = await allowSearch(supabase);
  if (allowed !== "ok") return { ok: false, reason: allowed };
  const result = await rawTextSearch(query, cleanLatLng(input.near), PLACE_FIELDS, 12);
  if (!result.ok) return result;
  return { ok: true, places: parsePlaces(result.json) };
}

/**
 * Where an address is on the map (for "near Home"). From the address's own
 * Google Maps link when it has the coordinates in it; otherwise by asking
 * Google (counted like a search). Null if it can't be found, searching isn't
 * set up, or this month's searches are used up.
 */
export async function locateAddress(text: string): Promise<LatLng | null> {
  if (typeof text !== "string" || text.trim() === "" || text.length > 300) return null;
  const fromLink = coordsFromMapsLink(text);
  if (fromLink) return fromLink;
  if (!apiKey()) return null;
  const supabase = await signedInClient();
  if (!supabase) return null;
  // The words only (a short link can't be searched for).
  const words = text.replace(/https?:\/\/\S+/g, "").replace(/\s*·\s*$/, "").trim();
  if (!words || (await allowSearch(supabase)) !== "ok") return null;
  const result = await rawTextSearch(words, null, "places.location", 1);
  if (!result.ok) return null;
  const first = (result.json as { places?: { location?: { latitude?: number; longitude?: number } }[] } | null)?.places?.[0]?.location;
  return first ? cleanLatLng({ lat: first.latitude, lng: first.longitude }) : null;
}

/** This month's count of Google searches and the limit (null when the count isn't set up). */
export async function placeSearchUsage(): Promise<{ used: number; limit: number } | null> {
  const supabase = await signedInClient();
  if (!supabase) return null;
  const month = new Date().toISOString().slice(0, 7) + "-01";
  const { data, error } = await supabase.from("service_usage").select("uses").eq("service", "google_places").eq("month", month).maybeSingle();
  if (error) return null;
  return { used: data?.uses ?? 0, limit: monthlyLimit() };
}

/**
 * Is the Google key working? One search asking only for place ids, which
 * Google doesn't charge for ("Text Search Essentials (IDs only)"), so it
 * isn't counted. For the Profile page's "Check services".
 */
export async function checkGooglePlaces(): Promise<{ state: "ok" | "off" | "error"; detail: string; usage: { used: number; limit: number } | null }> {
  if (!apiKey()) return { state: "off", detail: "No GOOGLE_MAPS_API_KEY in Vercel yet.", usage: null };
  const supabase = await signedInClient();
  if (!supabase) return { state: "error", detail: "Sign in again.", usage: null };
  // The test search counts toward the monthly cap like any other.
  const allowed = await allowSearch(supabase);
  if (allowed !== "ok") {
    const usage = await placeSearchUsage();
    return allowed === "limit"
      ? { state: "ok", detail: "The key was working; this month's searches are used up, so they're paused until next month.", usage }
      : { state: "error", detail: "Searches are paused until the newest database file (the monthly cap) is run in Supabase.", usage };
  }
  const result = await rawTextSearch("coffee in San Francisco", null, "places.id", 1);
  const usage = await placeSearchUsage();
  if (!result.ok) return { state: "error", detail: result.message ?? "Couldn't search.", usage };
  if (!usage) {
    return { state: "error", detail: "The key works, but searches are paused until the newest database file (the monthly cap) is run in Supabase.", usage };
  }
  return { state: "ok", detail: "The key works.", usage };
}

"use server";

import { parseMovies, parseProviders, tmdbRequest, type FoundMovie, type MovieList, type WatchProvider } from "@/lib/movies";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * Movies from TMDB, asked on the server so the key (TMDB_API_KEY in Vercel:
 * either TMDB's short API key or its long read access token) stays secret.
 * In theaters now and popular are kept for an hour (Next's fetch cache), so
 * TMDB is asked rarely however many people look. Only for someone signed in.
 */

export type MovieSearchResult = { ok: true; movies: FoundMovie[] } | { ok: false; reason: "not-set-up" | "signed-out" | "failed" };
export type ProvidersResult = { ok: true; providers: WatchProvider[]; link: string | null } | { ok: false; reason: "not-set-up" | "signed-out" | "failed" };

const env = (name: string) => process.env[name]?.trim() || null;
const base = () => env("TMDB_API_BASE") ?? "https://api.themoviedb.org/3";
/** The country for "in theaters" and "where to watch" (US unless set). */
const region = () => (env("TMDB_REGION") ?? "US").toUpperCase().slice(0, 2);

async function signedIn(): Promise<boolean> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user);
}

async function tmdb(path: string, params: Record<string, string>, keepFor: number): Promise<unknown> {
  const key = env("TMDB_API_KEY")!;
  const { url, headers } = tmdbRequest(base(), key, path, params);
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(8000), next: { revalidate: keepFor } });
  if (!response.ok) throw new Error(`TMDB answered ${response.status}`);
  return response.json();
}

/** A list (in theaters now, or popular), or a search for a movie by name. */
export async function findMovies(input: { list?: MovieList; query?: string }): Promise<MovieSearchResult> {
  if (!env("TMDB_API_KEY")) return { ok: false, reason: "not-set-up" };
  if (!(await signedIn())) return { ok: false, reason: "signed-out" };
  const query = typeof input?.query === "string" ? input.query.trim().slice(0, 100) : "";
  try {
    if (query) return { ok: true, movies: parseMovies(await tmdb("/search/movie", { query, include_adult: "false", language: "en-US", page: "1" }, 600)) };
    const list: MovieList = input?.list === "now_playing" ? "now_playing" : "popular";
    const params: Record<string, string> = { language: "en-US", page: "1" };
    if (list === "now_playing") params.region = region();
    return { ok: true, movies: parseMovies(await tmdb(`/movie/${list}`, params, 3600)) };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/** Where one movie can be streamed, rented or bought. */
export async function movieProviders(id: number): Promise<ProvidersResult> {
  if (!env("TMDB_API_KEY")) return { ok: false, reason: "not-set-up" };
  if (!Number.isInteger(id) || id <= 0) return { ok: false, reason: "failed" };
  if (!(await signedIn())) return { ok: false, reason: "signed-out" };
  try {
    return { ok: true, ...parseProviders(await tmdb(`/movie/${id}/watch/providers`, {}, 3600), region()) };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

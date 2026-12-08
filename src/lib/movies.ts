/**
 * Movies, from TMDB (The Movie Database, themoviedb.org): what's in theaters
 * now, what's popular, a search for any movie, and where a movie can be
 * streamed, rented or bought (TMDB's data comes from JustWatch). Free with a
 * key for a non-commercial app, as long as TMDB is credited (MovieFinder
 * does). The key stays on the server: app/(app)/movie-search-actions.ts.
 *
 * Letterboxd's API is by request only and Fandango has no public API, so
 * showtimes are a link: Fandango's search for the movie.
 */

export interface FoundMovie {
  id: number;
  title: string;
  /** "2026", or null if TMDB has no release date. */
  year: string | null;
  overview: string;
  /** A small poster's address, or null. */
  poster: string | null;
  /** TMDB's average score out of 10 (one decimal), or null with too few votes. */
  rating: number | null;
  /** The movie's page on TMDB. */
  url: string;
}

export interface WatchProvider {
  name: string;
  logo: string | null;
  /** Streaming (with a subscription, or free), renting or buying. */
  kind: "stream" | "rent" | "buy";
}

export type MovieList = "now_playing" | "popular";

const IMAGES = "https://image.tmdb.org/t/p";

export function posterUrl(path: unknown, size = "w185"): string | null {
  return typeof path === "string" && /^\/[\w.-]+$/.test(path) ? `${IMAGES}/${size}${path}` : null;
}

/**
 * The request for a TMDB path. A key that is a long "read access token"
 * (TMDB's v4 token, starting "eyJ") goes in a header; a short v3 key goes in
 * the address. Either kind works.
 */
export function tmdbRequest(base: string, key: string, path: string, params: Record<string, string>): { url: string; headers: Record<string, string> } {
  const search = new URLSearchParams(params);
  const bearer = key.startsWith("eyJ");
  if (!bearer) search.set("api_key", key);
  return {
    url: `${base.replace(/\/$/, "")}${path}?${search.toString()}`,
    headers: bearer ? { accept: "application/json", authorization: `Bearer ${key}` } : { accept: "application/json" },
  };
}

/** A page of movies (now playing, popular or a search), cleaned up; ones without a title are dropped. */
export function parseMovies(json: unknown): FoundMovie[] {
  const results = (json as { results?: unknown })?.results;
  if (!Array.isArray(results)) return [];
  const out: FoundMovie[] = [];
  for (const raw of results) {
    const m = raw as Record<string, unknown>;
    const id = typeof m.id === "number" ? m.id : NaN;
    const title = typeof m.title === "string" ? m.title.trim() : "";
    if (!Number.isFinite(id) || !title) continue;
    const release = typeof m.release_date === "string" ? m.release_date : "";
    const votes = typeof m.vote_count === "number" ? m.vote_count : 0;
    const average = typeof m.vote_average === "number" ? m.vote_average : NaN;
    out.push({
      id,
      title: title.slice(0, 120),
      year: /^\d{4}/.test(release) ? release.slice(0, 4) : null,
      overview: typeof m.overview === "string" ? m.overview.trim().slice(0, 600) : "",
      poster: posterUrl(m.poster_path),
      rating: votes >= 20 && Number.isFinite(average) ? Math.round(average * 10) / 10 : null,
      url: `https://www.themoviedb.org/movie/${id}`,
    });
  }
  return out;
}

/** Where a movie can be watched in a country (streaming first), and TMDB's page listing them. */
export function parseProviders(json: unknown, region: string): { providers: WatchProvider[]; link: string | null } {
  const country = ((json as { results?: Record<string, unknown> })?.results ?? {})[region] as Record<string, unknown> | undefined;
  if (!country) return { providers: [], link: null };
  const providers: WatchProvider[] = [];
  const seen = new Set<string>();
  const add = (list: unknown, kind: WatchProvider["kind"]) => {
    if (!Array.isArray(list)) return;
    for (const raw of list) {
      const p = raw as Record<string, unknown>;
      const name = typeof p.provider_name === "string" ? p.provider_name.trim() : "";
      if (!name || seen.has(name)) continue;
      seen.add(name);
      providers.push({ name, logo: posterUrl(p.logo_path, "w92"), kind });
    }
  };
  add(country.flatrate, "stream");
  add(country.free, "stream");
  add(country.ads, "stream");
  add(country.rent, "rent");
  add(country.buy, "buy");
  const link = typeof country.link === "string" && country.link.startsWith("https://") ? country.link : null;
  return { providers, link };
}

/** Showtimes near you: Fandango's search for the movie (Fandango has no public API to ask directly). */
export function showtimesUrl(title: string): string {
  return `https://www.fandango.com/search?q=${encodeURIComponent(title)}&mode=all`;
}

/** Is this idea about watching a movie (so it gets a movie finder)? */
export function isMovieIdea(title: string | null | undefined): boolean {
  return /\b(movies?|films?|cinema|watch party|theaters?|theatres?)\b/i.test(title ?? "");
}

/** Which list a movie idea starts on: going out to see one starts with what's in theaters. */
export function movieListFor(title: string | null | undefined): MovieList {
  return /\b(cinema|see a movie|theaters?|theatres?)\b/i.test(title ?? "") ? "now_playing" : "popular";
}

/** "★ 7.8 · 2026" for a movie card. */
export function movieLine(movie: Pick<FoundMovie, "year" | "rating">): string {
  return [movie.rating !== null ? `★ ${movie.rating.toFixed(1)}` : null, movie.year].filter(Boolean).join(" · ");
}

/** The event's details for a chosen movie: its name and year, and where to look it up (and find showtimes). */
export function movieDetails(movie: Pick<FoundMovie, "title" | "year" | "url">, inTheaters: boolean): string {
  const lines = [`🎬 ${movie.title}${movie.year ? ` (${movie.year})` : ""}: ${movie.url}`];
  if (inTheaters) lines.push(`Showtimes: ${showtimesUrl(movie.title)}`);
  return lines.join("\n");
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { useId, useState, type FormEvent } from "react";
import { findMovies, movieProviders } from "@/app/(app)/movie-search-actions";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { movieLine, showtimesUrl, type FoundMovie, type MovieList } from "@/lib/movies";

const NOT_SET_UP = "Movies aren't switched on yet. Site owner: add a free TMDB key in Vercel as TMDB_API_KEY (README, \"Movies\").";

type Tab = MovieList | "search";

/**
 * Find a movie to watch: what's in theaters now (with a link to showtimes on
 * Fandango), what's popular, or any movie by name. Tapping one shows its
 * story and where it can be streamed, rented or bought; the pick button
 * (`pickLabel`) uses it. Data from TMDB, credited at the bottom as its terms
 * ask.
 */
export function MovieFinder({
  start = "popular",
  onPick,
  onClose,
  pickLabel = "Pick this movie",
}: {
  /** Which list to open on: in theaters (going out to see one) or popular. */
  start?: MovieList;
  onPick: (movie: FoundMovie, inTheaters: boolean) => void;
  onClose: () => void;
  pickLabel?: string;
}) {
  const ids = useId();
  const [tab, setTab] = useState<Tab>(start);
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(null);

  const list = useQuery({
    queryKey: ["movies", tab, tab === "search" ? query : ""],
    enabled: tab !== "search" || query !== "",
    staleTime: 30 * 60_000,
    retry: false,
    queryFn: () => findMovies(tab === "search" ? { query } : { list: tab }),
  });
  const result = list.data;

  const search = (event: FormEvent) => {
    event.preventDefault();
    const q = typed.trim();
    if (!q) return;
    setQuery(q);
    setTab("search");
    setOpen(null);
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "now_playing", label: "🎟️ In theaters" },
    { id: "popular", label: "🔥 Popular" },
    ...(query ? [{ id: "search" as const, label: `🔍 “${query}”` }] : []),
  ];

  return (
    <Dialog open onClose={onClose} title="Movies" wide>
      <div className="space-y-3">
        <form onSubmit={search} className="flex gap-2" role="search">
          <label htmlFor={`${ids}-q`} className="sr-only">
            Find a movie
          </label>
          <input id={`${ids}-q`} className="field min-w-0 flex-1" placeholder="Find any movie…" value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} />
          <Button type="submit" variant="dark" icon="globe" disabled={!typed.trim()}>
            Find
          </Button>
        </form>
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Movies">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => {
                setTab(t.id);
                setOpen(null);
              }}
              className={`btn btn-sm tile ${tab === t.id ? "tile-locked" : "tile-dark"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {list.isLoading ? (
          <p className="animate-blink py-6 text-center text-ink-dim" role="status">
            Looking…
          </p>
        ) : result && !result.ok ? (
          <p className="slot px-3 py-4 text-ink-dim" role="alert">
            {result.reason === "not-set-up" ? NOT_SET_UP : result.reason === "signed-out" ? "Sign in again to look for movies." : "Couldn't reach TMDB just now. Try again in a moment."}
          </p>
        ) : list.isError ? (
          <p className="slot px-3 py-4 text-ink-dim" role="alert">
            Couldn&apos;t reach TMDB just now. Try again in a moment.
          </p>
        ) : result?.ok && result.movies.length === 0 ? (
          <p className="slot px-3 py-4 text-ink-dim">No movies found{tab === "search" ? ` for “${query}”` : ""}.</p>
        ) : result?.ok ? (
          <ul className="slot divide-y-2 divide-black" aria-label="Movies found">
            {result.movies.slice(0, 20).map((movie) => (
              <MovieRow
                key={movie.id}
                movie={movie}
                open={open === movie.id}
                inTheaters={tab === "now_playing"}
                onToggle={() => setOpen((o) => (o === movie.id ? null : movie.id))}
                onPick={() => onPick(movie, tab === "now_playing")}
                pickLabel={pickLabel}
              />
            ))}
          </ul>
        ) : null}

        <p className="text-[14px] text-ink-faint">
          Movie data and posters from <a className="link" href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer">TMDB</a>. This
          product uses the TMDB API but is not endorsed or certified by TMDB. Where to watch: JustWatch, via TMDB.
        </p>
      </div>
    </Dialog>
  );
}

function MovieRow({
  movie,
  open,
  inTheaters,
  onToggle,
  onPick,
  pickLabel,
}: {
  movie: FoundMovie;
  open: boolean;
  inTheaters: boolean;
  onToggle: () => void;
  onPick: () => void;
  pickLabel: string;
}) {
  const providers = useQuery({
    queryKey: ["movie-providers", movie.id],
    enabled: open,
    staleTime: 60 * 60_000,
    retry: false,
    queryFn: () => movieProviders(movie.id),
  });
  const found = providers.data?.ok ? providers.data : null;
  const streaming = found?.providers.filter((p) => p.kind === "stream") ?? [];
  const renting = found?.providers.filter((p) => p.kind !== "stream") ?? [];
  return (
    <li>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-3 px-3 py-2 text-left hover:bg-panel-2">
        {movie.poster ? (
          // eslint-disable-next-line @next/next/no-img-element -- a small poster from TMDB's image server
          <img src={movie.poster} alt="" width={46} height={69} loading="lazy" className="h-[69px] w-[46px] shrink-0 border-2 border-black object-cover" />
        ) : (
          <span className="flex h-[69px] w-[46px] shrink-0 items-center justify-center border-2 border-black text-[22px]" aria-hidden="true">
            🎬
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-ink">{movie.title}</span>
          <span className="block text-[15px] text-ink-faint">{movieLine(movie)}</span>
          {!open && movie.overview && <span className="line-clamp-2 block text-[15px] text-ink-dim">{movie.overview}</span>}
        </span>
        <PixelIcon name={open ? "up" : "down"} size={10} className="mt-2 shrink-0 text-ink-faint" />
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3">
          {movie.overview && <p className="text-[16px] text-ink-dim">{movie.overview}</p>}
          <div className="text-[15px]">
            {providers.isLoading ? (
              <span className="animate-blink text-ink-faint">Looking up where to watch…</span>
            ) : found && found.providers.length > 0 ? (
              <span className="text-ink-dim">
                {streaming.length > 0 && (
                  <>
                    <span className="text-ink">Stream:</span> {streaming.map((p) => p.name).join(", ")}
                  </>
                )}
                {streaming.length > 0 && renting.length > 0 && " · "}
                {renting.length > 0 && (
                  <>
                    <span className="text-ink">Rent or buy:</span> {renting.slice(0, 4).map((p) => p.name).join(", ")}
                  </>
                )}
              </span>
            ) : found ? (
              <span className="text-ink-faint">{inTheaters ? "Only in theaters for now." : "Not streaming anywhere we know of."}</span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="join" icon="plus" onClick={onPick}>
              {pickLabel}
            </Button>
            {inTheaters && (
              <a href={showtimesUrl(movie.title)} target="_blank" rel="noopener noreferrer" className="btn btn-sm tile tile-dark">
                Showtimes
              </a>
            )}
            <a href={found?.link ?? movie.url} target="_blank" rel="noopener noreferrer" className="btn btn-sm tile tile-dark">
              More
            </a>
          </div>
        </div>
      )}
    </li>
  );
}

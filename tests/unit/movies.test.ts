import { describe, expect, it } from "vitest";
import { isMovieIdea, movieDetails, movieLine, movieListFor, parseMovies, parseProviders, posterUrl, showtimesUrl, tmdbRequest } from "@/lib/movies";

describe("movies from TMDB", () => {
  it("sends a short key in the address and a read access token in a header", () => {
    const short = tmdbRequest("https://api.themoviedb.org/3/", "abc123", "/movie/now_playing", { region: "US" });
    expect(short.url).toBe("https://api.themoviedb.org/3/movie/now_playing?region=US&api_key=abc123");
    expect(short.headers.authorization).toBeUndefined();
    const token = tmdbRequest("https://api.themoviedb.org/3", "eyJhbGciOi.token", "/search/movie", { query: "dune part two" });
    expect(token.url).toBe("https://api.themoviedb.org/3/search/movie?query=dune+part+two");
    expect(token.headers.authorization).toBe("Bearer eyJhbGciOi.token");
  });

  it("reads a page of movies, skipping ones without a title", () => {
    const movies = parseMovies({
      results: [
        { id: 693134, title: "Dune: Part Two", release_date: "2024-02-27", overview: "Paul Atreides unites…", poster_path: "/abc.jpg", vote_average: 8.153, vote_count: 6000 },
        { id: 2, title: "  ", release_date: "2024-01-01" },
        { id: 3, title: "Tiny Film", release_date: "", vote_average: 9.9, vote_count: 3, poster_path: "not a path" },
      ],
    });
    expect(movies).toEqual([
      {
        id: 693134,
        title: "Dune: Part Two",
        year: "2024",
        overview: "Paul Atreides unites…",
        poster: "https://image.tmdb.org/t/p/w185/abc.jpg",
        rating: 8.2,
        url: "https://www.themoviedb.org/movie/693134",
      },
      { id: 3, title: "Tiny Film", year: null, overview: "", poster: null, rating: null, url: "https://www.themoviedb.org/movie/3" },
    ]);
    expect(parseMovies(null)).toEqual([]);
    expect(posterUrl("/x.png", "w92")).toBe("https://image.tmdb.org/t/p/w92/x.png");
  });

  it("lists where to watch in one country, streaming first and each service once", () => {
    const json = {
      results: {
        US: {
          link: "https://www.themoviedb.org/movie/1/watch?locale=US",
          flatrate: [{ provider_name: "Max", logo_path: "/max.jpg" }],
          rent: [{ provider_name: "Apple TV" }, { provider_name: "Max" }],
          buy: [{ provider_name: "Apple TV" }, { provider_name: "Google Play Movies" }],
        },
        GB: { flatrate: [{ provider_name: "Sky Go" }] },
      },
    };
    expect(parseProviders(json, "US")).toEqual({
      link: "https://www.themoviedb.org/movie/1/watch?locale=US",
      providers: [
        { name: "Max", logo: "https://image.tmdb.org/t/p/w92/max.jpg", kind: "stream" },
        { name: "Apple TV", logo: null, kind: "rent" },
        { name: "Google Play Movies", logo: null, kind: "buy" },
      ],
    });
    expect(parseProviders(json, "FR")).toEqual({ providers: [], link: null });
  });

  it("knows which ideas are about movies, and where each starts", () => {
    for (const title of ["Movie night", "See a movie", "Watch party", "Film club", "Cinema", "movies"]) expect(isMovieIdea(title), title).toBe(true);
    for (const title of ["Brunch", "Board games", "Moving day", null]) expect(isMovieIdea(title), String(title)).toBe(false);
    expect(movieListFor("See a movie")).toBe("now_playing");
    expect(movieListFor("Cinema")).toBe("now_playing");
    expect(movieListFor("Movie night")).toBe("popular");
  });

  it("links to showtimes and writes the event's details", () => {
    expect(showtimesUrl("Dune: Part Two")).toBe("https://www.fandango.com/search?q=Dune%3A%20Part%20Two&mode=all");
    const movie = { title: "Dune: Part Two", year: "2024", url: "https://www.themoviedb.org/movie/693134", rating: 8.2 };
    expect(movieLine(movie)).toBe("★ 8.2 · 2024");
    expect(movieDetails(movie, false)).toBe("🎬 Dune: Part Two (2024): https://www.themoviedb.org/movie/693134");
    expect(movieDetails(movie, true)).toMatch(/\nShowtimes: https:\/\/www\.fandango\.com\/search\?q=Dune/);
  });
});

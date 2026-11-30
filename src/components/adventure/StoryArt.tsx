"use client";

import { useMemo } from "react";
import type { HeroId } from "@/lib/adventure/heroes";
import { FilmPlayer } from "./film/engine";
import { FILMS } from "./film/films";

/**
 * The story's films: a short animated pixel film for each scene of Chapter 1
 * (film/films.tsx), above its words. The two heroes appear as themselves
 * (the one who started the adventure is "first", left on the island). Each
 * plays when the scene appears and can be skipped or replayed; with reduced
 * motion it shows its last moment.
 */
export function StoryArt({ scene, first, second }: { scene: string; first: HeroId | null; second: HeroId | null }) {
  const make = FILMS[scene];
  const film = useMemo(() => (make ? make({ first, second }) : null), [make, first, second]);
  if (!film) return null;
  return <FilmPlayer key={scene} film={film} />;
}

/** Whether a scene has a film. */
export function hasStoryArt(scene: string): boolean {
  return Object.hasOwn(FILMS, scene);
}

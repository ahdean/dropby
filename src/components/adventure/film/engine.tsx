"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * A tiny film engine for the story: a scene is drawn once as SVG, and things
 * in it move along timelines ("tracks") of key moments. The camera is a
 * track too: where it looks (x, y in the world) and how close (s). Between
 * keys, values ease smoothly. Each frame only sets transforms and opacity on
 * the tracked groups, so nothing re-renders while it plays.
 *
 * In a track's keys: x, y (position), s (scale; for the camera, zoom),
 * o (opacity), r (rotation, degrees) and fx (1 or -1: facing; it switches,
 * it doesn't ease). A value not mentioned in a key stays as it was.
 */
export type Key = { t: number; x?: number; y?: number; s?: number; o?: number; r?: number; fx?: 1 | -1 };
export type Tracks = Record<string, Key[]>;

export interface Caption {
  from: number;
  to: number;
  text: string;
}

export interface Film {
  /** What it shows, for screen readers. */
  title: string;
  /** Seconds. */
  duration: number;
  tracks: Tracks;
  captions: Caption[];
  draw: () => ReactNode;
}

/** The view is 192 × 96 units; the camera centres on a point of the world and zooms. */
export const VIEW_W = 192;
export const VIEW_H = 96;

type Values = { x: number; y: number; s: number; o: number; r: number; fx: number };

export function sample(keys: Key[], t: number): Values {
  const out: Values = { x: 0, y: 0, s: 1, o: 1, r: 0, fx: 1 };
  for (const prop of ["x", "y", "s", "o", "r"] as const) {
    let prev: Key | undefined;
    let next: Key | undefined;
    for (const k of keys) {
      if (k[prop] === undefined) continue;
      if (k.t <= t) prev = k;
      else {
        next = k;
        break;
      }
    }
    if (prev && next) {
      const u = (t - prev.t) / (next.t - prev.t);
      const eased = u * u * (3 - 2 * u);
      out[prop] = prev[prop]! + (next[prop]! - prev[prop]!) * eased;
    } else if (prev) out[prop] = prev[prop]!;
    else if (next) out[prop] = next[prop]!;
  }
  let facing: number | undefined;
  for (const k of keys) {
    if (k.fx === undefined) continue;
    if (k.t <= t || facing === undefined) facing = k.fx;
    if (k.t > t) break;
  }
  if (facing !== undefined) out.fx = facing;
  return out;
}

function transformOf(v: Values, camera: boolean): string {
  if (camera) return `translate(${VIEW_W / 2} ${VIEW_H / 2}) scale(${v.s}) translate(${-v.x} ${-v.y})`;
  return `translate(${v.x} ${v.y}) rotate(${v.r} 0 -5) scale(${v.fx * v.s} ${v.s})`;
}

const TracksContext = createContext<Tracks>({});

/**
 * A tracked group: placed (and shown) as its track says, from the first
 * frame. Groups without a track are left alone. `camera` marks the camera.
 */
export function A({ id, camera, children }: { id: string; camera?: boolean; children?: ReactNode }) {
  const tracks = useContext(TracksContext);
  const keys = tracks[id];
  const v = keys ? sample(keys, 0) : null;
  return (
    <g data-track={keys ? id : undefined} data-camera={camera ? "1" : undefined} transform={v ? transformOf(v, Boolean(camera)) : undefined} opacity={v && v.o !== 1 ? v.o : undefined}>
      {children}
    </g>
  );
}

/** How big one 8-bit pixel is, in the view's units: 0.75 makes the picture 256 × 128 pixels. */
export const PIXEL = 0.75;

/**
 * A filter that turns whatever it's on into big square pixels: it takes the
 * colour at the middle of each PIXEL-sized square and fills the square with
 * it (a dot in each square, the picture kept only at the dots, each dot then
 * grown to fill its square).
 */
function Pixelate({ id }: { id: string }) {
  const dot = PIXEL / 3;
  return (
    <filter id={id} x="0" y="0" width={VIEW_W} height={VIEW_H} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
      <feFlood x={dot} y={dot} width={dot} height={dot} floodColor="#000" />
      <feComposite width={PIXEL} height={PIXEL} />
      <feTile result="dots" />
      <feComposite in="SourceGraphic" in2="dots" operator="in" />
      <feMorphology operator="dilate" radius={dot} />
    </filter>
  );
}

/**
 * Plays a film: the picture, its captions along the bottom, and a bar with how
 * far it's got, Replay and Skip. With reduced motion it shows the last moment.
 */
export function FilmPlayer({ film }: { film: Film }) {
  const pixelId = `px${useId().replace(/[^A-Za-z0-9]/g, "")}`;
  const svg = useRef<SVGSVGElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const captions = useRef<(HTMLDivElement | null)[]>([]);
  const skip = useRef(false);
  const [take, setTake] = useState(0);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const root = svg.current;
    if (!root) return;
    const nodes = [...root.querySelectorAll<SVGGElement>("[data-track]")]
      .map((el) => ({ el, keys: film.tracks[el.dataset.track!], camera: el.dataset.camera === "1" }))
      .filter((n) => n.keys);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = reduce || skip.current ? film.duration : Math.min(film.duration, (now - start) / 1000);
      for (const n of nodes) {
        const v = sample(n.keys, t);
        n.el.setAttribute("transform", transformOf(v, n.camera));
        n.el.setAttribute("opacity", String(Math.max(0, Math.min(1, v.o))));
      }
      film.captions.forEach((c, i) => {
        const el = captions.current[i];
        if (el) el.style.opacity = t >= c.from && t < c.to + (i === film.captions.length - 1 ? 999 : 0) ? "1" : "0";
      });
      if (bar.current) bar.current.style.width = `${(t / film.duration) * 100}%`;
      if (t < film.duration) raf = requestAnimationFrame(frame);
      else setEnded(true);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [film, take]);

  return (
    <figure className="story-art relative overflow-hidden border-4 border-black bg-black" aria-label={film.title}>
      <div className="relative">
        <TracksContext.Provider value={film.tracks}>
          <svg key={take} ref={svg} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="block w-full" shapeRendering="crispEdges" role="img" aria-label={film.title}>
            <defs>
              <Pixelate id={pixelId} />
            </defs>
            {/* the picture, in chunky 8-bit pixels (speech bubbles left out: they're drawn on top) */}
            <g className="film-world" filter={`url(#${pixelId})`}>
              {film.draw()}
            </g>
            {/* the same scene again with only the speech bubbles and sounds showing, sharp, so the words read */}
            <g className="film-overlay" aria-hidden="true">
              {film.draw()}
            </g>
          </svg>
        </TracksContext.Provider>
        {film.captions.map((c, i) => (
          <div
            key={`${take}-${i}`}
            ref={(el) => {
              captions.current[i] = el;
            }}
            className="pointer-events-none absolute bottom-1.5 left-1.5 max-w-[78%] whitespace-pre-line border-2 border-black bg-[#fff4b8] px-1.5 py-0.5 font-display text-[9px] leading-snug text-[#2b2321] transition-opacity duration-300 sm:text-[11px]"
            style={{ opacity: i === 0 && c.from === 0 ? 1 : 0 }}
          >
            {c.text}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1 bg-black px-1 py-0.5">
        <div className="h-1.5 flex-1 bg-white/20" aria-hidden="true">
          <div ref={bar} className="h-full bg-[#f2c94c]" style={{ width: 0 }} />
        </div>
        {ended ? (
          <button
            type="button"
            className="px-1 text-[13px] leading-none text-white hover:text-[#f2c94c]"
            onClick={() => {
              skip.current = false;
              setEnded(false);
              setTake((t) => t + 1);
            }}
          >
            ↻ Replay
          </button>
        ) : (
          <button type="button" className="px-1 text-[13px] leading-none text-white hover:text-[#f2c94c]" onClick={() => (skip.current = true)}>
            ⏭ Skip
          </button>
        )}
      </div>
    </figure>
  );
}

// --- Making tracks -----------------------------------------------------------------

/** Keys put in time order (tracks can be built from pieces). */
export const keys = (...parts: Key[][]): Key[] => parts.flat().sort((a, b) => a.t - b.t);
/** Visible from `from` to `to` (fading in and out). */
export const show = (from: number, to: number, fade = 0.25): Key[] => [
  { t: 0, o: 0 },
  { t: from, o: 0 },
  { t: from + fade, o: 1 },
  { t: to, o: 1 },
  { t: to + fade, o: 0 },
];
/** Hidden until `at`, then visible for good. */
export const appear = (at: number, fade = 0.25): Key[] => [
  { t: 0, o: 0 },
  { t: at, o: 0 },
  { t: at + fade, o: 1 },
];
/** Visible until `at`, then gone. */
export const vanish = (at: number, fade = 0.25): Key[] => [
  { t: 0, o: 1 },
  { t: at, o: 1 },
  { t: at + fade, o: 0 },
];
/** Moving through points: [time, x, y]. */
export const path = (...points: [number, number, number][]): Key[] => points.map(([t, x, y]) => ({ t, x, y }));
/** The camera: [time, x, y, zoom]. */
export const camera = (...points: [number, number, number, number][]): Key[] => points.map(([t, x, y, s]) => ({ t, x, y, s }));
/** Facing switches: [time, 1 | -1]. */
export const facing = (...points: [number, 1 | -1][]): Key[] => points.map(([t, fx]) => ({ t, fx }));
/** Fading between opacities: [time, opacity]. */
export const fade = (...points: [number, number][]): Key[] => points.map(([t, o]) => ({ t, o }));

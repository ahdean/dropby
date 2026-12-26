"use client";

import { useEffect, useRef, useState } from "react";
import { calmDown } from "../person-sprites";
import { drawFilm, scout, speak } from "./draw";
import { shotAt, type Film } from "./films";
import { painted } from "./painted";
import { H, prepare, W } from "./stage";

/** Pictures a second: enough for pixel people, and easy on a phone. */
const RATE = 24;
/** How long the last scene goes on moving after the end, in seconds. */
const LINGER = 40;

/**
 * Plays a film: the picture, a bar with how far it's got, and under them its
 * captions with Replay or Skip. It waits for the first pictures of the
 * people and the place (they're made in the background, the first needed
 * first). With reduced motion it shows the last moment.
 */
export function FilmPlayer({ film }: { film: Film }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speech = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const captions = useRef<(HTMLDivElement | null)[]>([]);
  const skip = useRef(false);
  const [take, setTake] = useState(0);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const [c, top] = [canvas.current, speech.current];
    const ctx = c?.getContext("2d");
    const words = top?.getContext("2d");
    if (!c || !top || !ctx || !words) return;
    const over = document.createElement("canvas");
    [over.width, over.height] = [W, H];
    const overCtx = over.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const font = getComputedStyle(top).fontFamily || "monospace";
    const { needs, jobs } = scout(film);
    const last = still ? needs.filter((n) => n.t >= film.duration - 0.2) : needs;
    const soon = last.filter((n) => n.t < 1.6 || still).length;
    let raf = 0;
    let t = still ? film.duration : 0;
    let clock = 0;
    let was = performance.now();
    let playing = false;
    let asked = 0;
    let seen = true;
    let done = false;
    const since = was;
    const watch = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver((e) => (seen = e[e.length - 1].isIntersecting));
    watch?.observe(c);
    /** The place on now, and the one coming, are painted. */
    const placed = (at: number) => jobs.filter((j) => j.t <= at + 0.1 && j.t >= film.shots[shotAt(film, at)].from - 0.1).every((j) => painted(j));
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - was < 1000 / RATE - 3) return;
      const dt = Math.min(0.12, (now - was) / 1000);
      was = now;
      if (!seen) return;
      if (skip.current && t < film.duration) t = film.duration;
      if (!playing) {
        const ready = placed(t);
        // (the people a few times a second: each look asks for what's missing)
        const missing = now - asked > 180 ? prepare(last, soon) : 1;
        if (now - asked > 180) asked = now;
        if (ready && (missing === 0 || now - since > 9000)) {
          playing = true;
          for (const j of jobs) if (!still || j.t >= film.duration - 0.2) painted(j);
        }
        if (!ready) return;
      } else if (placed(t)) {
        if (!still) {
          t += dt;
          clock += dt;
        }
      } else return;
      if (t > film.duration + LINGER) return cancelAnimationFrame(raf);
      const said = drawFilm(ctx, overCtx, film, t, clock);
      if (!playing) {
        ctx.fillStyle = "rgba(13,11,26,0.55)";
        ctx.fillRect(0, 0, W, H);
      }
      const dpr = window.devicePixelRatio || 1;
      const [w, h] = [Math.round(top.clientWidth * dpr), Math.round(top.clientHeight * dpr)];
      if (top.width !== w || top.height !== h) [top.width, top.height] = [w, h];
      words.clearRect(0, 0, w, h);
      if (playing) speak(words, said, w / W, dpr, font);
      film.captions.forEach((q, i) => {
        const el = captions.current[i];
        if (el) el.style.opacity = t >= q.from && t < q.to + (i === film.captions.length - 1 ? 999 : 0) ? "1" : "0";
      });
      if (bar.current) bar.current.style.width = `${Math.min(1, t / film.duration) * 100}%`;
      if (t >= film.duration && !done) {
        done = true;
        setEnded(true);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      watch?.disconnect();
      calmDown();
    };
  }, [film, take]);

  return (
    <figure className="relative overflow-hidden border-4 border-black bg-[#14101f]" aria-label={film.title}>
      <div className="relative" style={{ aspectRatio: `${W} / ${H}` }}>
        <canvas ref={canvas} width={W} height={H} role="img" aria-label={film.title} className="absolute inset-0 h-full w-full bg-[#0d0b1a] [image-rendering:pixelated]" />
        <canvas ref={speech} aria-hidden="true" className="absolute inset-0 h-full w-full font-display" />
      </div>
      <div className="h-1 bg-[#3a3450]" aria-hidden="true">
        <div ref={bar} className="h-full bg-[#f2c94c]" style={{ width: 0 }} />
      </div>
      <div className="flex items-center gap-1 bg-[#14101f] py-1 pl-2 pr-1">
        {/* the captions, one on top of the other under the picture, where they hide nothing */}
        <div className="relative h-4 flex-1 sm:h-5">
          {film.captions.map((c, i) => (
            <div
              key={`${take}-${i}`}
              ref={(el) => {
                captions.current[i] = el;
              }}
              className="absolute inset-0 truncate font-display text-[10px] leading-4 text-[#fff4b8] transition-opacity duration-300 sm:text-[13px] sm:leading-5"
              style={{ opacity: i === 0 && c.from === 0 ? 1 : 0 }}
            >
              {c.text}
            </div>
          ))}
        </div>
        {ended ? (
          <button
            type="button"
            className="px-1 text-[13px] leading-none text-[#fffdf6] hover:text-[#f2c94c]"
            onClick={() => {
              skip.current = false;
              setEnded(false);
              setTake((n) => n + 1);
            }}
          >
            ↻ Replay
          </button>
        ) : (
          <button type="button" className="px-1 text-[13px] leading-none text-[#fffdf6] hover:text-[#f2c94c]" onClick={() => (skip.current = true)}>
            ⏭ Skip
          </button>
        )}
      </div>
    </figure>
  );
}

"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { spriteRuns } from "@/components/mara/sprites";
import {
  ARENA_RADIUS,
  COUNTDOWN,
  MATCH_SECONDS,
  createArena,
  results,
  step,
  type Arena,
  type ArenaHero,
  type ArenaInput,
  type ArenaResult,
} from "@/lib/adventure/arena";
import { HEROES, type HeroId } from "@/lib/adventure/heroes";
import { activeSkills, type SkillId } from "@/lib/adventure/skills";
import { HERO_PALETTES, heroSprite } from "./hero-art";
import { HeroPortrait } from "./HeroPortrait";

/** The canvas draws the world (−170…170) at this many pixels per unit. */
const SCALE = 2;
const SIZE = ARENA_RADIUS * 2 * SCALE;

/** Each hero's picture drawn once onto a small canvas, to stamp into the arena. */
function heroStamps(): Record<HeroId, HTMLCanvasElement> {
  const out = {} as Record<HeroId, HTMLCanvasElement>;
  for (const h of HEROES) {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 16;
    const ctx = c.getContext("2d")!;
    for (const run of spriteRuns(heroSprite(h.id), HERO_PALETTES[h.id])) {
      ctx.fillStyle = run.fill;
      ctx.fillRect(run.x, run.y, run.w, 1);
    }
    out[h.id] = c;
  }
  return out;
}

const CRITTER_COLOURS = ["#6bbf59", "#e9b949", "#7fb3e0"];

function draw(ctx: CanvasRenderingContext2D, arena: Arena, stamps: Record<HeroId, HTMLCanvasElement>) {
  const px = (v: number) => (v + ARENA_RADIUS) * SCALE;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SIZE, SIZE);
  // The floor: sand in a stone ring.
  ctx.fillStyle = "#6b5a3e";
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE / 2, ARENA_RADIUS * SCALE, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d8c49a";
  ctx.beginPath();
  ctx.arc(SIZE / 2, SIZE / 2, (ARENA_RADIUS - 6) * SCALE, 0, Math.PI * 2);
  ctx.fill();
  // The platforms where everyone started.
  for (const r of arena.runners) {
    ctx.fillStyle = "#3a3a42";
    ctx.fillRect(px(r.homeX) - 13, px(r.homeY) - 9, 26, 18);
    ctx.fillStyle = "#9a9aa6";
    ctx.fillRect(px(r.homeX) - 11, px(r.homeY) - 7, 22, 14);
  }
  // Effects.
  for (const g of arena.rings) {
    ctx.strokeStyle = g.tone === "stun" ? "#f2c94c" : g.tone === "net" ? "#ffffff" : "#e89a9a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px(g.x), px(g.y), g.r * SCALE, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const tr of arena.traps) {
    ctx.strokeStyle = arena.t >= tr.armedAt ? "#5a3a22" : "#a98a62";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px(tr.x) - 7, px(tr.y) - 7);
    ctx.lineTo(px(tr.x) + 7, px(tr.y) + 7);
    ctx.moveTo(px(tr.x) + 7, px(tr.y) - 7);
    ctx.lineTo(px(tr.x) - 7, px(tr.y) + 7);
    ctx.stroke();
  }
  // Critters: little round things with eyes.
  for (const c of arena.critters) {
    if (c.caughtBy !== null) continue;
    const x = Math.round(px(c.x));
    const y = Math.round(px(c.y));
    // outline, two ears and a body, then eyes and feet
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(x - 9, y - 7, 18, 14);
    ctx.fillRect(x - 8, y - 11, 5, 5);
    ctx.fillRect(x + 3, y - 11, 5, 5);
    ctx.fillStyle = CRITTER_COLOURS[c.look];
    ctx.fillRect(x - 7, y - 5, 14, 10);
    ctx.fillRect(x - 7, y - 9, 3, 4);
    ctx.fillRect(x + 4, y - 9, 3, 4);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(x - 5, y - 3, 4, 4);
    ctx.fillRect(x + 1, y - 3, 4, 4);
    ctx.fillStyle = "#2b2321";
    ctx.fillRect(x - 4, y - 2, 2, 2);
    ctx.fillRect(x + 2, y - 2, 2, 2);
    ctx.fillRect(x - 6, y + 7, 4, 2);
    ctx.fillRect(x + 2, y + 7, 4, 2);
  }
  // Runners: their hero's picture, you and your partner ringed.
  for (const r of [...arena.runners].sort((a, b) => a.y - b.y)) {
    const x = Math.round(px(r.x));
    const y = Math.round(px(r.y));
    if (r.you || r.partner) {
      ctx.strokeStyle = r.you ? "#f2c94c" : "#4caf50";
      ctx.lineWidth = 3;
      ctx.strokeRect(x - 18, y - 18, 36, 36);
    }
    if (arena.t < r.shieldUntil) {
      ctx.strokeStyle = "#7fb3e0";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    if (r.facing < 0) ctx.scale(-1, 1);
    ctx.globalAlpha = arena.t < r.stunnedUntil ? 0.55 : 1;
    ctx.drawImage(stamps[r.heroId], -16, -16, 32, 32);
    ctx.restore();
    if (arena.t < r.stunnedUntil) {
      ctx.fillStyle = "#f2c94c";
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText("✦ ✦", x, y - 20);
    }
    if (r.you || r.partner) {
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#2b2321";
      ctx.fillText(r.you ? "You" : r.name.split(" ")[0], x, y + 31);
    }
  }
  // Pop-up words: +1, Stunned!, skill names.
  for (const e of arena.events) {
    const age = arena.t - e.t;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.2);
    ctx.fillStyle = e.tone === "good" ? "#2e7d32" : e.tone === "bad" ? "#c62828" : "#5d4037";
    ctx.font = "bold 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText(e.text, px(e.x), px(e.y) - age * 20);
    ctx.globalAlpha = 1;
  }
  // The countdown.
  if (arena.t < 0.6) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, SIZE / 2 - 40, SIZE, 80);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px monospace";
    ctx.textAlign = "center";
    ctx.fillText(arena.t < 0 ? String(Math.ceil(-arena.t)) : "Go!", SIZE / 2, SIZE / 2 + 16);
  }
}

const KEY_DIRS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

interface Hud {
  t: number;
  captures: number;
  place: number;
  ready: Partial<Record<SkillId, number>>;
}

/**
 * The arena on screen. Steer with the arrow keys (or WASD), or press and hold
 * where you want to run (on a phone, touch and drag). Skills: the buttons
 * under the arena, or the number keys.
 */
export function ArenaGame({
  you,
  partner,
  level,
  borrow,
  onFinish,
  busy,
  note,
}: {
  you: ArenaHero;
  partner: ArenaHero | null;
  level: number;
  borrow: { you?: Record<string, number>; partner?: Record<string, number> };
  onFinish: (result: ArenaResult) => void;
  busy: boolean;
  note: string | null;
}) {
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [hud, setHud] = useState<Hud>({ t: -COUNTDOWN, captures: 0, place: 1, ready: {} });
  const [result, setResult] = useState<ArenaResult | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<Arena | null>(null);
  const keys = useRef(new Set<string>());
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const pending = useRef<SkillId | null>(null);
  const skills = activeSkills(you.skills);

  useEffect(() => {
    if (phase !== "play") return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const stamps = heroStamps();
    arena.current = createArena({ you, partner, level, seed: Math.floor(Math.random() * 2 ** 31), borrow });
    let last = performance.now();
    let lastHud = 0;
    let frame = 0;
    const loop = (now: number) => {
      const a = arena.current!;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      let dx = 0;
      let dy = 0;
      for (const k of keys.current) {
        const d = KEY_DIRS[k];
        if (d) {
          dx += d[0];
          dy += d[1];
        }
      }
      const input: ArenaInput = { dir: dx || dy ? { x: dx, y: dy } : null, to: pointer.current, use: pending.current };
      pending.current = null;
      step(a, dt, input);
      draw(ctx, a, stamps);
      if (now - lastHud > 200 || a.over) {
        lastHud = now;
        const me = a.runners.find((r) => r.you)!;
        const place = 1 + a.runners.filter((r) => r.captures > me.captures).length;
        setHud({ t: a.t, captures: me.captures, place, ready: { ...me.readyAt } });
      }
      if (a.over) {
        const r = results(a);
        setResult(r);
        setPhase("done");
        onFinish(r);
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onKeyDown = (event: KeyboardEvent) => {
      if (KEY_DIRS[event.key]) {
        event.preventDefault();
        keys.current.add(event.key);
      }
      const n = Number(event.key);
      if (n >= 1 && n <= skills.length) pending.current = skills[n - 1].id;
    };
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.key);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    const held = keys.current;
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      held.clear();
    };
    // The match is set up once each time play starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const toWorld = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * ARENA_RADIUS * 2 - ARENA_RADIUS,
      y: ((e.clientY - rect.top) / rect.height) * ARENA_RADIUS * 2 - ARENA_RADIUS,
    };
  };

  if (phase === "intro") {
    return (
      <div className="space-y-3">
        <div className="slot flex items-center gap-3 px-3 py-3">
          <HeroPortrait id={you.heroId} size={48} />
          <div className="min-w-0 flex-1 text-ink-dim">
            Twenty heroes on stone platforms in a ring. At &ldquo;Go!&rdquo;, catch as many critters as you can in a minute. Your partner&apos;s hero
            is in there too, playing by their skills; the other eighteen are rivals.
          </div>
        </div>
        <p className="text-[16px] text-ink-faint">
          Steer with the arrow keys or WASD, or press where you want to run (touch and drag on a phone). Skills: the buttons under the arena, or keys 1–
          {Math.max(1, skills.length)}.
          {skills.length === 0 && " You have no button skills yet: learn some in the Hero tab."}
        </p>
        <Button variant="join" icon="right" onClick={() => setPhase("play")}>
          Enter the arena
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 text-ink">
        <span>⏱ {Math.max(0, Math.ceil(hud.t < 0 ? MATCH_SECONDS : MATCH_SECONDS - hud.t))}s</span>
        <span>Caught {hud.captures}</span>
        <span className="text-ink-dim">Place {hud.place} of 20</span>
      </div>
      <div className="relative mx-auto w-full max-w-[560px]">
        <canvas
          ref={canvas}
          width={SIZE}
          height={SIZE}
          className="pixelated block aspect-square w-full touch-none select-none"
          aria-label="The arena"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            pointer.current = toWorld(e);
          }}
          onPointerMove={(e) => {
            if (pointer.current) pointer.current = toWorld(e);
          }}
          onPointerUp={() => (pointer.current = null)}
          onPointerCancel={() => (pointer.current = null)}
        />
        {phase === "done" && result && (
          <div className="absolute inset-0 overflow-y-auto bg-black/70 p-3 text-white">
            <p className="text-center font-display text-[12px]">
              {result.place === 1 ? "You won!" : `You finished ${result.place} of 20`} · {result.captures} caught
            </p>
            <p className="mt-1 text-center text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
            <ol className="mx-auto mt-2 max-w-xs space-y-[2px] text-[15px]">
              {result.standings.map((s, i) => (
                <li key={i} className={`flex justify-between gap-3 ${s.you ? "text-[#f2c94c]" : s.partner ? "text-[#8fd694]" : ""}`}>
                  <span className="truncate">
                    {i + 1}. {s.you ? "You" : s.name}
                    {s.partner ? " (partner)" : ""}
                  </span>
                  <span>{s.captures}</span>
                </li>
              ))}
            </ol>
            <div className="mt-3 text-center">
              <Button variant="join" onClick={() => setPhase("play")} disabled={busy}>
                Again
              </Button>
            </div>
          </div>
        )}
      </div>
      {skills.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Skills">
          {skills.map((s, i) => {
            const wait = Math.max(0, (hud.ready[s.id] ?? -Infinity) - hud.t);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`btn btn-sm tile ${wait > 0 ? "tile-dark opacity-60" : "tile-locked"}`}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pending.current = s.id;
                  }}
                  aria-label={`${s.name} (key ${i + 1})`}
                >
                  <span aria-hidden="true">{s.emoji}</span>
                  {s.name}
                  <span className="text-[13px] opacity-80">{wait > 0 ? `${Math.ceil(wait)}s` : i + 1}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

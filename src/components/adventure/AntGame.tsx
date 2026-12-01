"use client";

import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import {
  ANT_H,
  ANT_W,
  ENTRANCE,
  ROLES,
  SEASON,
  SURFACE,
  capacity,
  colonyScore,
  count,
  createColony,
  markPile,
  setSplit,
  stepColony,
  tunnels,
  type Colony,
  type Role,
} from "@/lib/adventure/ants";

type Ctx = CanvasRenderingContext2D;

/** An ant seen from the side: three body parts, legs and feelers. */
function drawAnt(ctx: Ctx, x: number, y: number, color: string, size: number, facing: number, t: number) {
  const step = Math.sin(t * 18 + x) * 1.2;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (const dx of [-2, 0, 2]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * size * 0.5, y);
    ctx.lineTo(x + dx * size * 0.5 + step * (dx === 0 ? -1 : 1), y + 3 * size);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  for (const [dx, r] of [
    [-2.6, 1.7],
    [0, 1.2],
    [2.3, 1.4],
  ] as const) {
    ctx.beginPath();
    ctx.arc(x + dx * size * facing, y, r * size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x + 3 * size * facing, y - 0.8 * size);
  ctx.lineTo(x + 4.6 * size * facing, y - 3 * size);
  ctx.stroke();
}

const PILE_COLOURS = { crumb: "#d8a85a", apple: "#c9453b", cake: "#f2a8c0" };

function drawColony(ctx: Ctx, c: Colony) {
  // Sky and grass above, soil below.
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE);
  sky.addColorStop(0, "#9fd2f2");
  sky.addColorStop(1, "#dff1fb");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ANT_W, SURFACE);
  ctx.fillStyle = "#7a5638";
  ctx.fillRect(0, SURFACE, ANT_W, ANT_H - SURFACE);
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 3 ? "#6a4a2e" : "#8a6644";
    ctx.fillRect((i * 97) % ANT_W, SURFACE + 8 + ((i * 53) % (ANT_H - SURFACE - 10)), 3, 2);
  }
  ctx.fillStyle = "#5aa64a";
  ctx.fillRect(0, SURFACE - 3, ANT_W, 6);
  for (let x = 4; x < ANT_W; x += 9) {
    ctx.fillStyle = x % 2 ? "#4a9a3a" : "#6bbf59";
    ctx.fillRect(x, SURFACE - 8 - (x % 4), 2, 6 + (x % 4));
  }
  // The red ants' nest, off to the right.
  ctx.fillStyle = "#a0583a";
  ctx.beginPath();
  ctx.ellipse(ANT_W - 18, SURFACE, 26, 12, 0, Math.PI, 0);
  ctx.fill();
  // Tunnels and chambers.
  ctx.strokeStyle = "#3a2618";
  ctx.lineCap = "round";
  ctx.lineWidth = 9;
  for (const [a, b] of tunnels(c)) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.fillStyle = "#3a2618";
  for (const ch of c.chambers) {
    ctx.beginPath();
    ctx.ellipse(ch.x, ch.y, ch.rx, ch.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The entrance mound.
  ctx.fillStyle = "#9a7450";
  ctx.beginPath();
  ctx.ellipse(ENTRANCE.x, SURFACE, 20, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#2a1a0e";
  ctx.beginPath();
  ctx.ellipse(ENTRANCE.x, SURFACE - 1, 6, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // The queen and her eggs, and the food store.
  const royal = c.chambers[0];
  ctx.fillStyle = "#f4ead6";
  c.eggs.forEach((_, i) => {
    ctx.beginPath();
    ctx.ellipse(royal.x - 22 + (i % 8) * 6, royal.y + 6 - Math.floor(i / 8) * 4, 2.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  drawAnt(ctx, royal.x + 12, royal.y - 2, "#2b1a12", 1.6, -1, 0);
  ctx.fillStyle = "#f2c94c";
  ctx.fillRect(royal.x + 8, royal.y - 13, 9, 3);
  const store = c.chambers[1];
  for (let i = 0; i < Math.min(18, Math.ceil(c.food / 2)); i++) {
    ctx.fillStyle = PILE_COLOURS.crumb;
    ctx.fillRect(store.x - 20 + (i % 9) * 5, store.y + 4 - Math.floor(i / 9) * 4, 4, 3);
  }
  // Food on the surface (the marked pile gets a flag).
  for (const p of c.piles) {
    const r = 4 + Math.sqrt(p.amount) * 1.6;
    ctx.fillStyle = PILE_COLOURS[p.kind];
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, r, r * 0.6, 0, Math.PI, 0);
    ctx.fill();
    if (p.id === c.marked) {
      ctx.strokeStyle = "#2b2321";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.lineTo(p.x, p.y - r - 18);
      ctx.stroke();
      ctx.fillStyle = "#f2c94c";
      ctx.fillRect(p.x, p.y - r - 18, 10, 7);
    }
  }
  // Ants, and the raiders.
  for (const a of c.ants) {
    drawAnt(ctx, a.x, a.y, a.role === "guard" ? "#1a1a2a" : "#2b1a12", a.role === "guard" ? 1.25 : 1, a.path[0] && a.path[0].x < a.x ? -1 : 1, c.t);
    if (a.carrying) {
      ctx.fillStyle = PILE_COLOURS.crumb;
      ctx.fillRect(a.x - 2, a.y - 6, 4, 3);
    }
  }
  for (const r of c.reds) drawAnt(ctx, r.x, r.y, "#c62828", 1.2, r.leaving ? 1 : -1, c.t);
}

/**
 * Ant Hill on screen: the nest under the ground, the surface above, and the
 * colony's work split below. Tap food on the surface to send foragers there.
 */
export function AntGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const colony = useRef<Colony | null>(null);
  const [view, setView] = useState<Colony | null>(null);
  const [running, setRunning] = useState(false);
  const reported = useRef(false);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let last = performance.now();
    let lastView = 0;
    const loop = (now: number) => {
      const c = colony.current;
      const ctx = canvas.current?.getContext("2d");
      if (!c || !ctx) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const next = stepColony(c, dt, Math.random);
      colony.current = next;
      drawColony(ctx, next);
      if (now - lastView > 200 || next.over) {
        lastView = now;
        setView(next);
      }
      if (next.over) {
        setRunning(false);
        if (!reported.current) {
          reported.current = true;
          onDone(colonyScore(next));
        }
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [running, onDone]);

  const start = () => {
    reported.current = false;
    colony.current = createColony();
    setView(colony.current);
    setRunning(true);
  };
  const change = (role: Role, by: number) => {
    if (!colony.current) return;
    colony.current = setSplit(colony.current, role, colony.current.split[role] + by);
    setView(colony.current);
  };
  const tap = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = colony.current;
    if (!c) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * ANT_W;
    const y = ((e.clientY - r.top) / r.height) * ANT_H;
    const pile = c.piles.find((p) => Math.hypot(p.x - x, p.y - y) < 22);
    if (pile) {
      colony.current = markPile(c, pile.id);
      setView(colony.current);
    }
  };

  const c = view;
  const left = c ? Math.max(0, Math.ceil(SEASON - c.t)) : SEASON;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        {c && (
          <span className="ml-auto flex flex-wrap items-center gap-3 text-ink">
            <span>
              🐜 {c.ants.length}/{capacity(c)}
            </span>
            <span>🥚 {c.eggs.length}</span>
            <span>🍪 {Math.floor(c.food)}</span>
            <span>⚔️ {c.defeated}</span>
            <span>
              ⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
            </span>
          </span>
        )}
      </div>
      <div className="relative mx-auto w-full max-w-[720px]">
        <canvas ref={canvas} width={ANT_W} height={ANT_H} className="block w-full touch-manipulation border-4 border-black" aria-label="The ant colony" onPointerDown={tap} />
        {c?.news && (
          <div className="pointer-events-none absolute inset-x-0 top-2 text-center">
            <span className="bg-black/60 px-2 py-1 text-[15px] text-white">{c.news.text}</span>
          </div>
        )}
        {(!c || c.over) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 p-4 text-center text-white">
            {c?.over && (
              <>
                <p className="font-display text-[12px]">Score {colonyScore(c)}</p>
                <p className="text-[16px]">
                  {c.ants.length} ants, {Math.floor(c.food)} food, {c.defeated} raiders beaten
                </p>
                <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
              </>
            )}
            {!c && (
              <p className="max-w-md text-[16px]">
                Grow your colony for one season. Choose how the ants split their work below: foragers fetch food, diggers make room, nurses raise the eggs, soldiers fight off red ant raids. Tap food on the surface to send
                foragers there first.
              </p>
            )}
            <Button variant="join" onClick={start}>
              {c ? "Play again" : "Start"}
            </Button>
          </div>
        )}
      </div>
      {c && (
        <ul className="grid gap-2 sm:grid-cols-2" aria-label="How the colony splits its work">
          {ROLES.map((r) => (
            <li key={r.id} className="slot flex items-center gap-2 px-2 py-1.5">
              <span className="text-[22px]" aria-hidden="true">
                {r.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-ink">
                  {r.name} <span className="text-ink-dim">· {count(c, r.id)}</span>
                </span>
                <span className="block text-[14px] text-ink-faint">{r.blurb}</span>
              </span>
              <IconButton icon="minus" label={`Fewer ${r.name.toLowerCase()}`} onClick={() => change(r.id, -1)} disabled={c.split[r.id] <= 0} />
              <span className="w-6 text-center text-ink" aria-label={`${r.name} share ${c.split[r.id]}`}>
                {c.split[r.id]}
              </span>
              <IconButton icon="plus" label={`More ${r.name.toLowerCase()}`} onClick={() => change(r.id, 1)} disabled={c.split[r.id] >= 10} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

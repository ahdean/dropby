"use client";

import { useEffect, useRef, useState } from "react";
import type MatterNS from "matter-js";
import { Button } from "@/components/ui/Button";
import { GROUND_Y, LAUNCH, MAX_PULL, ROCK_R, SLING, TARGET_POINTS, WORLD_H, WORLD_W, buildLevel, clearBonus, flightAt, type SiegeLevel } from "@/lib/adventure/siege";

type Matter = typeof MatterNS;
const STEP = 1000 / 60;
/** A critter that drops further than this (about two thirds of a floor) is knocked out by the fall. */
const FALL_MAX = 45;
type Body = MatterNS.Body;

interface Hud {
  level: number;
  score: number;
  rocks: number;
  left: number;
  theme: string;
  message: string | null;
  phase: "aim" | "flying" | "cleared" | "over";
}

/** What the drawing needs each frame (kept out of React state). */
interface World {
  M: Matter;
  engine: MatterNS.Engine;
  level: SiegeLevel;
  blocks: Body[];
  targets: Body[];
  rock: Body | null;
  rocks: number;
  score: number;
  pull: { x: number; y: number } | null;
  /** When the flying rock was let go, and when everything last moved. */
  launchedAt: number;
  stillSince: number;
  puffs: { x: number; y: number; t: number; text: string }[];
  phase: Hud["phase"];
  message: string | null;
  messageUntil: number;
}

function drawWorld(ctx: CanvasRenderingContext2D, w: World, now: number) {
  const th = w.level.theme;
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, th.sky[0]);
  sky.addColorStop(1, th.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Scenery in the background.
  ctx.font = "34px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.globalAlpha = 0.85;
  th.scenery.forEach((s, i) => ctx.fillText(s, 60 + i * 290 + (i === 0 ? 0 : 40), i === 0 ? 50 : GROUND_Y - 22));
  ctx.globalAlpha = 1;
  // The ground.
  ctx.fillStyle = th.ground;
  ctx.fillRect(0, GROUND_Y, WORLD_W, WORLD_H - GROUND_Y);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(0, GROUND_Y, WORLD_W, 3);
  // Blocks, with a grain or brick line along them.
  for (const b of w.blocks) {
    const v = b.vertices;
    ctx.beginPath();
    ctx.moveTo(v[0].x, v[0].y);
    for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
    ctx.closePath();
    ctx.fillStyle = th.block;
    ctx.fill();
    ctx.strokeStyle = th.edge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.translate(b.position.x, b.position.y);
    ctx.rotate(b.angle);
    const bw = (b as Body & { w: number }).w;
    const bh = (b as Body & { h: number }).h;
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (bw > bh) {
      ctx.moveTo(-bw / 2 + 4, 0);
      ctx.lineTo(bw / 2 - 4, 0);
    } else {
      ctx.moveTo(0, -bh / 2 + 4);
      ctx.lineTo(0, bh / 2 - 4);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Critters.
  ctx.font = "24px serif";
  for (const t of w.targets) {
    ctx.save();
    ctx.translate(t.position.x, t.position.y);
    ctx.rotate(t.angle);
    ctx.fillText(th.target, 0, 1);
    ctx.restore();
  }
  // The sling, and the rock in it (or flying).
  ctx.strokeStyle = "#5a3a22";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(SLING.x, GROUND_Y);
  ctx.lineTo(SLING.x, SLING.y + 30);
  ctx.lineTo(SLING.x - 14, SLING.y - 6);
  ctx.moveTo(SLING.x, SLING.y + 30);
  ctx.lineTo(SLING.x + 14, SLING.y - 6);
  ctx.stroke();
  const held = w.phase === "aim" && w.rocks > 0;
  const at = held ? { x: SLING.x - (w.pull?.x ?? 0), y: SLING.y - (w.pull?.y ?? 0) } : null;
  if (at) {
    ctx.strokeStyle = "#3a2a1a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(SLING.x - 14, SLING.y - 6);
    ctx.lineTo(at.x, at.y);
    ctx.lineTo(SLING.x + 14, SLING.y - 6);
    ctx.stroke();
    // Where it will go.
    if (w.pull) {
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      for (let s = 4; s <= 44; s += 4) {
        const p = flightAt(w.pull, s);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const rockAt = at ?? w.rock?.position;
  if (rockAt) {
    ctx.fillStyle = "#6a6a72";
    ctx.beginPath();
    ctx.arc(rockAt.x, rockAt.y, ROCK_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9a9aa4";
    ctx.beginPath();
    ctx.arc(rockAt.x - 3, rockAt.y - 3, ROCK_R / 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Puffs where things were knocked out.
  for (const p of w.puffs) {
    const age = (now - p.t) / 700;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10 + age * 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b2321";
    ctx.font = "bold 16px monospace";
    ctx.fillText(p.text, p.x, p.y - 20 - age * 20);
    ctx.globalAlpha = 1;
  }
}

/**
 * Siege Smash on screen: drag back from anywhere to pull the sling (the
 * dots show where the rock will fly), let go to fire. Knock out every
 * critter to move on to the next level, and the next theme.
 */
export function SiegeGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [run, setRun] = useState(0);
  const reported = useRef(false);

  useEffect(() => {
    if (run === 0) return;
    let frame = 0;
    let cancelled = false;
    let M: Matter;
    const setUp = (levelNo: number, score: number) => {
      const level = buildLevel(levelNo, Math.random);
      const engine = M.Engine.create({ enableSleeping: true });
      const th = level.theme;
      const ground = M.Bodies.rectangle(WORLD_W / 2, GROUND_Y + 40, WORLD_W * 3, 80, { isStatic: true, friction: 0.9, label: "ground" });
      const blocks = level.blocks.map((b) => Object.assign(M.Bodies.rectangle(b.x, b.y, b.w, b.h, { friction: th.friction, density: th.density, label: "block" }), { w: b.w, h: b.h }));
      // Each critter remembers how high it started, so a fall can knock it out.
      const targets = level.targets.map((t) => Object.assign(M.Bodies.circle(t.x, t.y, t.r, { friction: 0.6, density: 0.0012, label: "target" }), { startY: t.y }));
      M.Composite.add(engine.world, [ground, ...blocks, ...targets]);
      const w: World = { M, engine, level, blocks, targets, rock: null, rocks: level.rocks, score, pull: null, launchedAt: 0, stillSince: 0, puffs: [], phase: "aim", message: `${th.name}: knock out the ${th.targets}!`, messageUntil: performance.now() + 2500 };
      // Knocked out by a hard enough bump; blocks break when hit hard (sand crumbles, metal never does).
      M.Events.on(engine, "collisionStart", (e) => {
        for (const pair of e.pairs) {
          const { bodyA, bodyB } = pair;
          const speed = Math.hypot(bodyA.velocity.x - bodyB.velocity.x, bodyA.velocity.y - bodyB.velocity.y);
          for (const [body, other] of [
            [bodyA, bodyB],
            [bodyB, bodyA],
          ] as const) {
            if (body.label === "target" && speed > 2.6 && w.targets.includes(body)) knockOut(w, body);
            // Blocks break when hit hard, or when they come crashing down onto the ground.
            if (body.label === "block" && speed > (other.label === "ground" ? th.breaks * 1.15 : th.breaks) && w.blocks.includes(body)) {
              M.Composite.remove(engine.world, body);
              w.blocks = w.blocks.filter((b) => b !== body);
              w.puffs.push({ x: body.position.x, y: body.position.y, t: performance.now(), text: "" });
              wakeAll(w);
            }
          }
        }
      });
      world.current = w;
      sync(w);
    };
    /** Something's gone: wake everything, so what it held up falls (sleeping bodies don't notice on their own). */
    const wakeAll = (w: World) => {
      for (const b of [...w.blocks, ...w.targets]) w.M.Sleeping.set(b, false);
    };
    const knockOut = (w: World, body: Body) => {
      w.M.Composite.remove(w.engine.world, body);
      w.targets = w.targets.filter((t) => t !== body);
      wakeAll(w);
      w.score += TARGET_POINTS;
      w.puffs.push({ x: body.position.x, y: body.position.y, t: performance.now(), text: `+${TARGET_POINTS}` });
    };
    const sync = (w: World) => {
      const now = performance.now();
      setHud({ level: w.level.level, score: w.score, rocks: w.rocks, left: w.targets.length, theme: w.level.theme.name, message: now < w.messageUntil ? w.message : null, phase: w.phase });
    };
    let last = performance.now();
    let acc = 0;
    let lastHud = 0;
    const loop = (now: number) => {
      const w = world.current;
      const ctx = canvas.current?.getContext("2d");
      if (!w || !ctx || cancelled) return;
      // Fixed physics steps (a sixtieth of a second), however fast the screen draws.
      acc = Math.min(acc + (now - last), STEP * 3);
      last = now;
      while (acc >= STEP) {
        w.M.Engine.update(w.engine, STEP);
        acc -= STEP;
      }
      // Critters that fall (a floor or more) are knocked out by the drop.
      for (const t of [...w.targets]) if (t.position.y - (t as Body & { startY: number }).startY > FALL_MAX) knockOut(w, t);
      // Critters pushed out of the world are knocked out too.
      for (const t of [...w.targets]) if (t.position.x < -40 || t.position.x > WORLD_W + 40) knockOut(w, t);
      // A flying rock: when everything has settled (or it's gone), the turn is over.
      if (w.phase === "flying") {
        const moving = [w.rock, ...w.blocks, ...w.targets].some((b) => b && !b.isSleeping && b.speed > 0.25);
        if (moving) w.stillSince = now;
        const gone = !w.rock || w.rock.position.x > WORLD_W + 60 || w.rock.position.x < -60;
        if ((now - w.stillSince > 700 || gone) && now - w.launchedAt > 1200) {
          if (w.rock) {
            w.M.Composite.remove(w.engine.world, w.rock);
            w.rock = null;
          }
          if (w.targets.length === 0) {
            const bonus = clearBonus(w.level.level, w.rocks);
            w.score += bonus;
            w.phase = "cleared";
            w.message = `Cleared! +${bonus} bonus`;
            w.messageUntil = now + 1800;
            const next = w.level.level + 1;
            window.setTimeout(() => !cancelled && setUp(next, w.score), 1600);
          } else if (w.rocks <= 0 || now - w.launchedAt > 12000) {
            w.phase = w.rocks <= 0 ? "over" : "aim";
            if (w.phase === "over") {
              w.message = `Out of rocks, with ${w.targets.length} still standing.`;
              w.messageUntil = now + 99999;
            }
          } else w.phase = "aim";
        }
      }
      if (w.phase === "aim" && w.targets.length === 0) {
        w.phase = "flying";
        w.launchedAt = now - 2000;
      }
      drawWorld(ctx, w, now);
      if (now - lastHud > 150) {
        lastHud = now;
        sync(w);
      }
      frame = requestAnimationFrame(loop);
    };
    void import("matter-js").then((mod) => {
      if (cancelled) return;
      M = (mod as unknown as { default?: Matter }).default ?? (mod as unknown as Matter);
      setUp(1, 0);
      frame = requestAnimationFrame(loop);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [run]);

  // The end: report the score once.
  useEffect(() => {
    if (hud?.phase === "over" && !reported.current) {
      reported.current = true;
      onDone(hud.score);
    }
  }, [hud, onDone]);

  const toWorld = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * WORLD_W, y: ((e.clientY - r.top) / r.height) * WORLD_H };
  };
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const w = world.current;
    if (!w || w.phase !== "aim" || w.rocks <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = toWorld(e);
    w.pull = { x: 0, y: 0 };
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const w = world.current;
    if (!w || !drag.current || w.phase !== "aim") return;
    const p = toWorld(e);
    let x = drag.current.x - p.x;
    let y = drag.current.y - p.y;
    const len = Math.hypot(x, y);
    if (len > MAX_PULL) {
      x = (x / len) * MAX_PULL;
      y = (y / len) * MAX_PULL;
    }
    w.pull = { x, y };
  };
  const onUp = () => {
    const w = world.current;
    drag.current = null;
    if (!w || !w.pull || w.phase !== "aim") return;
    const pull = w.pull;
    w.pull = null;
    if (Math.hypot(pull.x, pull.y) < 15) return;
    const { M } = w;
    const rock = M.Bodies.circle(SLING.x, SLING.y, ROCK_R, { density: 0.006, restitution: 0.3, friction: 0.5, frictionAir: 0, label: "rock" });
    M.Composite.add(w.engine.world, rock);
    M.Body.setVelocity(rock, { x: pull.x * LAUNCH, y: pull.y * LAUNCH });
    w.rock = rock;
    w.rocks -= 1;
    w.phase = "flying";
    w.launchedAt = performance.now();
    w.stillSince = performance.now();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="dark" icon="left" onClick={onBack}>
          Training
        </Button>
        {hud && (
          <span className="ml-auto flex flex-wrap items-center gap-3 text-ink">
            <span>
              Level {hud.level}: {hud.theme}
            </span>
            <span>Score {hud.score}</span>
            <span aria-label={`${hud.rocks} rocks left`}>🪨 × {hud.rocks}</span>
            <span>{hud.left} left</span>
          </span>
        )}
      </div>
      <div className="relative mx-auto w-full max-w-[900px]">
        <canvas
          ref={canvas}
          width={WORLD_W}
          height={WORLD_H}
          className="block w-full touch-none select-none border-4 border-black"
          aria-label="Siege Smash"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
        {hud?.message && hud.phase !== "over" && (
          <div className="pointer-events-none absolute inset-x-0 top-3 text-center">
            <span className="bg-black/60 px-2 py-1 font-display text-[10px] text-white">{hud.message}</span>
          </div>
        )}
        {(!hud || hud.phase === "over") && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 p-4 text-center text-white">
            {hud?.phase === "over" && (
              <>
                <p className="font-display text-[12px]">Score {hud.score}</p>
                <p className="text-[16px]">{hud.message}</p>
                <p className="text-[16px]">{busy ? "Saving…" : (note ?? "")}</p>
              </>
            )}
            {!hud && <p className="max-w-md text-[16px]">Drag back anywhere to pull the sling, aim with the dots, and let go. Knock out every critter in the tower to reach the next level: a new place, a new tower.</p>}
            <Button
              variant="join"
              onClick={() => {
                reported.current = false;
                setHud(null);
                setRun((n) => n + 1);
              }}
            >
              {hud ? "Play again" : "Start"}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

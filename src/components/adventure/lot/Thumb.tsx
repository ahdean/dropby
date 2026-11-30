"use client";

import { useEffect, useRef } from "react";
import { COLORS, GROUND, ITEM, type ItemId } from "@/lib/adventure/home";
import { project, levelZ } from "./iso";
import { WALL_ART } from "./models";
import { drawThing, thingBox } from "./render";

/** A thing's little picture: its model at an angle, or a wall thing's face. */
export function Thumb({ item, color, size = 44 }: { item: ItemId; color?: number; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    el.width = size * dpr;
    el.height = size * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, el.width, el.height);
    const def = ITEM[item];
    if (def.layer === "wall") {
      // Flat, on a bit of wall.
      const w = def.w * 8;
      const scale = (size * dpr * 0.9) / Math.max(w, 20);
      ctx.setTransform(scale, 0, 0, scale, (size * dpr - w * scale) / 2, (size * dpr - 20 * scale) / 2);
      ctx.fillStyle = "#e8dcc4";
      ctx.fillRect(0, 0, w, 20);
      const tint = COLORS[color ?? def.tint ?? 0]?.hex ?? COLORS[0].hex;
      for (const part of (WALL_ART[item] ?? "").split("|")) {
        const [k, ...rest] = part.trim().split(/\s+/);
        if (k !== "r") continue;
        const [x, y, ww, h] = rest.slice(0, 4).map(Number);
        const c = rest[4];
        ctx.fillStyle = c === "T" ? tint : c.startsWith("#") ? c : ({ D: "#7a6a5a", L: "#f4ead8", k: "#2b2321", i: "#f4f2ee", y: "#f2c94c", r: "#c9453b", b: "#4a78c2", p: "#f2a8c0", m: "#a3a3ab", M: "#55555e", W: "#6a4428", G: "#4f9a3a", H: "#6bbf59" } as Record<string, string>)[c] ?? "#888";
        ctx.fillRect(x, y, ww, h);
      }
      return;
    }
    const p = { item, x: 0, y: 0, lv: GROUND, c: color };
    const box = thingBox(p, 0);
    const corners = [project(box.x0, box.y1, box.z0), project(box.x1, box.y0, box.z0), project(box.x0, box.y0, box.z1), project(box.x1, box.y1, box.z0)];
    const x0 = Math.min(...corners.map((c) => c[0]));
    const x1 = Math.max(...corners.map((c) => c[0]));
    const y0 = Math.min(...corners.map((c) => c[1])) - 2;
    const y1 = Math.max(...corners.map((c) => c[1]));
    const scale = (size * dpr * 0.92) / Math.max(x1 - x0, y1 - y0);
    ctx.setTransform(scale, 0, 0, scale, (size * dpr - (x1 - x0) * scale) / 2 - x0 * scale, (size * dpr - (y1 - y0) * scale) / 2 - y0 * scale);
    void levelZ;
    drawThing(ctx, p, 0);
  }, [item, color, size]);
  return <canvas ref={ref} style={{ width: size, height: size }} className="shrink-0" aria-hidden="true" />;
}

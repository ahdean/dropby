"use client";

import { useState, type ReactNode } from "react";
import { SpriteGroup } from "@/components/mara/PixelArt";
import type { Sprite } from "@/components/mara/sprites";
import type { HeroId } from "@/lib/adventure/heroes";
import { HERO_PALETTES, heroSprite } from "./hero-art";
import {
  FISH,
  FISH_PALETTE,
  GOOSE_DOWN,
  GOOSE_PALETTE,
  GOOSE_UP,
  GRAN,
  GRAN_PALETTE,
  PHONE,
  PHONE_PALETTE,
  ROOK,
  ROOK_PALETTE,
  SHELL,
  SHELL_PALETTE,
} from "./story-sprites";

/**
 * The story's comic panels: a small animated pixel picture for each scene of
 * Chapter 1, above its words. The two heroes appear as themselves (the one
 * who started the adventure is "first", left on the island). Each panel is a
 * 96 × 48 pixel scene; the movement is CSS (.sa-* in globals.css), plays
 * when the scene appears, and can be replayed. With reduced motion, the
 * panels are still pictures.
 *
 * Adding a panel: add an entry to PANELS under the scene's id.
 */

type Cast = { first: HeroId | null; second: HeroId | null };
/** `captions`: the panel draws its own captions (one per frame of a strip); `caption` still names it. */
type Panel = { caption: string; captions?: boolean; draw: (cast: Cast) => ReactNode };

// --- Building blocks -----------------------------------------------------------

/** A hero (grey while not chosen yet). `flip` faces the other way; `lie` lies them down asleep. */
function Hero({ id, x, y, flip, lie, s = 1, className }: { id: HeroId | null; x: number; y: number; flip?: boolean; lie?: boolean; s?: number; className?: string }) {
  const palette = id ? HERO_PALETTES[id] : GREY;
  return <Thing art={heroSprite(id ?? "mara-ranger")} palette={palette} x={x} y={y} flip={flip} lie={lie} s={s} className={className} />;
}
const GREY = { k: "#2b2321", a: "#9a9a9a", b: "#cfcfcf", p: "#bdbdbd", c: "#8a8a8a", d: "#6a6a6a", w: "#eeeeee", y: "#bdbdbd" };

/** A sprite placed in the panel. The placement is an outer group, so an animation (on the inner one) doesn't undo it. */
function Thing({ art, palette, x, y, flip, lie, s = 1, className }: { art: Sprite; palette: Record<string, string>; x: number; y: number; flip?: boolean; lie?: boolean; s?: number; className?: string }) {
  const parts = [`translate(${x} ${y})`, s !== 1 ? `scale(${s})` : "", flip ? `translate(${art.width} 0) scale(-1 1)` : "", lie ? `rotate(-90 ${art.width / 2} ${art.height / 2})` : ""];
  return (
    <g transform={parts.filter(Boolean).join(" ")}>
      <SpriteGroup art={art} palette={palette} className={className} />
    </g>
  );
}

/** Sky (or anything) in flat horizontal bands, top to bottom. */
function Bands({ colors, y0 = 0, y1 }: { colors: string[]; y0?: number; y1: number }) {
  const h = (y1 - y0) / colors.length;
  return (
    <>
      {colors.map((c, i) => (
        <rect key={i} x={0} y={y0 + i * h} width={96} height={h + 0.5} fill={c} />
      ))}
    </>
  );
}

/** Water with little waves drifting. */
function Sea({ y, h, color, light }: { y: number; h: number; color: string; light: string }) {
  const dashes: ReactNode[] = [];
  for (let row = 0; row * 5 + 2 < h; row++)
    for (let x = -12; x < 108; x += 12) dashes.push(<rect key={`${row}-${x}`} x={x + (row % 2) * 6} y={y + 2 + row * 5} width={4} height={1} fill={light} />);
  return (
    <>
      <rect x={0} y={y} width={96} height={h} fill={color} />
      <g className="sa-waves">{dashes}</g>
    </>
  );
}

function Pine({ x, y, color = "#2f5a2a" }: { x: number; y: number; color?: string }) {
  return (
    <>
      <rect x={x + 3} y={y + 12} width={2} height={3} fill="#5a3a22" />
      <polygon points={`${x + 4},${y} ${x + 8},${y + 7} ${x},${y + 7}`} fill={color} />
      <polygon points={`${x + 4},${y + 3} ${x + 9},${y + 12} ${x - 1},${y + 12}`} fill={color} />
    </>
  );
}

function Tent({ x, y, color, dark }: { x: number; y: number; color: string; dark: string }) {
  return (
    <>
      <polygon points={`${x},${y + 10} ${x + 7},${y} ${x + 14},${y + 10}`} fill={color} stroke="#2b2321" strokeWidth={0.5} />
      <polygon points={`${x + 7},${y + 3} ${x + 9},${y + 10} ${x + 5},${y + 10}`} fill={dark} />
    </>
  );
}

/** A campfire: two flame shapes taking turns. `out`: just the logs and a wisp. */
function Fire({ x, y, out }: { x: number; y: number; out?: boolean }) {
  return (
    <>
      <rect x={x} y={y + 5} width={8} height={1} fill={out ? "#6a6a6a" : "#7a4a22"} />
      <rect x={x + 1} y={y + 6} width={6} height={1} fill={out ? "#4a4a4a" : "#5a3418"} />
      {!out && (
        <>
          <g className="sa-flame-a">
            <rect x={x + 2} y={y + 2} width={4} height={3} fill="#f08a2a" />
            <rect x={x + 3} y={y} width={2} height={2} fill="#f08a2a" />
            <rect x={x + 3} y={y + 3} width={2} height={2} fill="#ffd84d" />
          </g>
          <g className="sa-flame-b">
            <rect x={x + 1} y={y + 2} width={5} height={3} fill="#f08a2a" />
            <rect x={x + 4} y={y} width={1} height={2} fill="#f08a2a" />
            <rect x={x + 2} y={y + 1} width={1} height={1} fill="#f08a2a" />
            <rect x={x + 3} y={y + 3} width={2} height={2} fill="#ffd84d" />
          </g>
        </>
      )}
    </>
  );
}

/** Puffs of smoke rising one after another. */
function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <>
      {[0, -1, -2].map((d) => (
        <rect key={d} className="sa-smoke" style={{ animationDelay: `${d}s` }} x={x} y={y} width={2} height={2} fill="#d8d8d8" />
      ))}
    </>
  );
}

function Zzz({ x, y }: { x: number; y: number }) {
  return (
    <>
      {[0, 0.8, 1.6].map((d) => (
        <text key={d} className="sa-zzz font-display" style={{ animationDelay: `${d}s` }} x={x} y={y} fontSize={3} fill="#ffffff" stroke="#2b2321" strokeWidth={0.3} paintOrder="stroke">
          z
        </text>
      ))}
    </>
  );
}

/** A sailboat: hull, mast and sail (people go in front of it). */
function Boat({ x, y, children }: { x: number; y: number; children?: ReactNode }) {
  return (
    <>
      <rect x={x + 13} y={y} width={1} height={14} fill="#5a3a22" />
      <polygon points={`${x + 14},${y + 1} ${x + 14},${y + 12} ${x + 22},${y + 12}`} fill="#ffffff" stroke="#2b2321" strokeWidth={0.4} />
      <rect x={x + 14} y={y + 8} width={5} height={1} fill="#d6453a" />
      {children}
      <polygon points={`${x},${y + 13} ${x + 26},${y + 13} ${x + 22},${y + 18} ${x + 4},${y + 18}`} fill="#8a5a2b" stroke="#2b2321" strokeWidth={0.5} />
    </>
  );
}

function House({ x, y, wall, roof }: { x: number; y: number; wall: string; roof: string }) {
  return (
    <>
      <rect x={x} y={y + 7} width={22} height={13} fill={wall} stroke="#2b2321" strokeWidth={0.5} />
      <polygon points={`${x - 2},${y + 7} ${x + 11},${y} ${x + 24},${y + 7}`} fill={roof} stroke="#2b2321" strokeWidth={0.5} />
      <rect x={x + 9} y={y + 13} width={4} height={7} fill="#5a3a22" />
      <rect x={x + 3} y={y + 10} width={4} height={3} fill="#bfe6ff" stroke="#2b2321" strokeWidth={0.3} />
      <rect x={x + 15} y={y + 10} width={4} height={3} fill="#bfe6ff" stroke="#2b2321" strokeWidth={0.3} />
    </>
  );
}

/** A speech bubble that pops in after `delay` seconds. */
function Bubble({ x, y, text, delay = 0 }: { x: number; y: number; text: string; delay?: number }) {
  const w = text.length * 3 + 4;
  return (
    <g className="sa-pop" style={{ animationDelay: `${delay}s` }}>
      <polygon points={`${x + 3},${y + 6.5} ${x + 7},${y + 6.5} ${x + 2},${y + 10}`} fill="#ffffff" stroke="#2b2321" strokeWidth={0.5} />
      <rect x={x} y={y} width={w} height={7} fill="#ffffff" stroke="#2b2321" strokeWidth={0.5} />
      <rect x={x + 3.3} y={y + 6} width={3.4} height={1} fill="#ffffff" />
      <text className="font-display" x={x + 2} y={y + 5} fontSize={3} fill="#2b2321">
        {text}
      </text>
    </g>
  );
}

/** A comic sound effect in a jagged burst ("OUCH!"), popping in after `delay`. */
function Bang({ x, y, text, delay = 0 }: { x: number; y: number; text: string; delay?: number }) {
  const rx = text.length * 1.9 + 4;
  const ry = 6;
  const points = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 1 : 0.68;
    return `${(x + Math.cos(a) * rx * r).toFixed(1)},${(y + Math.sin(a) * ry * r).toFixed(1)}`;
  }).join(" ");
  return (
    <g className="sa-pop" style={{ animationDelay: `${delay}s` }}>
      <g className="sa-shake">
        <polygon points={points} fill="#ffe14d" stroke="#2b2321" strokeWidth={0.5} />
        <text className="font-display" x={x} y={y + 1.5} fontSize={3.5} textAnchor="middle" fill="#d6453a">
          {text}
        </text>
      </g>
    </g>
  );
}

function Caption({ text }: { text: string }) {
  return (
    <>
      <rect x={1} y={1} width={text.length * 2.4 + 4} height={6} fill="#fff4b8" stroke="#2b2321" strokeWidth={0.5} />
      <text className="font-display" x={3} y={5.2} fontSize={2.4} fill="#2b2321">
        {text}
      </text>
    </>
  );
}

/** Shown from `from` seconds until `to` (or for good): one frame of a comic strip played in a single panel. */
function Frame({ from, to, children }: { from: number; to?: number; children: ReactNode }) {
  if (to === undefined) {
    return from > 0 ? (
      <g className="sa-after" style={{ animationDuration: `${from}s` }}>
        {children}
      </g>
    ) : (
      <>{children}</>
    );
  }
  return (
    <g className="sa-window" style={{ animationDelay: `${from}s`, animationDuration: `${to - from}s` }}>
      {children}
    </g>
  );
}

/** Tears running down from a hero's eyes (the hero drawn at x, y, scale s). */
function Tears({ x, y, s = 1, delay = 0 }: { x: number; y: number; s?: number; delay?: number }) {
  return (
    <>
      {[
        [4, 0],
        [11, 0.7],
      ].map(([dx, d]) => (
        <rect key={dx} className="sa-tear" style={{ animationDelay: `${delay + d}s` }} x={x + dx * s} y={y + 8 * s} width={1} height={1.6} fill="#7fd0ff" />
      ))}
    </>
  );
}

/** A little rain cloud over someone's head. */
function Gloom({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <g className="sa-pop" style={{ animationDelay: `${delay}s` }}>
      <rect x={x + 3} y={y - 1} width={4} height={1} fill="#6a6f7a" />
      <rect x={x + 1} y={y} width={8} height={3} fill="#6a6f7a" />
      <rect x={x} y={y + 1} width={10} height={2} fill="#6a6f7a" />
      {[1.5, 4.5, 7.5].map((dx, i) => (
        <rect key={dx} className="sa-rain" style={{ animationDelay: `${i * 0.25}s` }} x={x + dx} y={y + 3.5} width={0.6} height={1.5} fill="#7fb3e0" />
      ))}
    </g>
  );
}

/** A thought bubble with a picture in it, trailing little puffs down to the thinker on its left. */
function Thought({ x, y, w, h, delay = 0, children }: { x: number; y: number; w: number; h: number; delay?: number; children: ReactNode }) {
  return (
    <g className="sa-pop" style={{ animationDelay: `${delay}s` }}>
      <circle cx={x - 3} cy={y + h + 3} r={0.8} fill="#ffffff" stroke="#2b2321" strokeWidth={0.4} />
      <circle cx={x - 0.5} cy={y + h + 1} r={1.3} fill="#ffffff" stroke="#2b2321" strokeWidth={0.4} />
      <rect x={x} y={y} width={w} height={h} rx={3} fill="#ffffff" stroke="#2b2321" strokeWidth={0.5} />
      {children}
    </g>
  );
}

/** A word on its own, popping in ("grumble…"). */
function Word({ x, y, text, delay = 0, color = "#ffffff", size = 3 }: { x: number; y: number; text: string; delay?: number; color?: string; size?: number }) {
  return (
    <g className="sa-pop" style={{ animationDelay: `${delay}s` }}>
      <text className="font-display" x={x} y={y} fontSize={size} fill={color} stroke="#2b2321" strokeWidth={0.4} paintOrder="stroke">
        {text}
      </text>
    </g>
  );
}

const DAY_SKY = ["#9fd4f5", "#b4ddf8", "#cbe9fb", "#e0f3ff"];
const SUNSET_SKY = ["#2b2a5c", "#5a3570", "#a8466c", "#e0704a", "#f7b05a"];
const DAWN_SKY = ["#3b3f7a", "#7a4f8f", "#c76b8f", "#f5a46b", "#ffd28a"];

// --- The panels ----------------------------------------------------------------

const PANELS: Record<string, Panel> = {
  camp: {
    caption: "That evening, on the island...",
    draw: ({ first }) => (
      <>
        <Bands colors={SUNSET_SKY} y1={21} />
        <circle cx={76} cy={21} r={5} fill="#ffcf6a" />
        <Sea y={20} h={8} color="#3a5f98" light="#7fa4d6" />
        <rect x={0} y={27} width={96} height={21} fill="#4f7a34" />
        <rect x={0} y={27} width={96} height={2} fill="#c9a96a" />
        <Pine x={2} y={14} />
        <Pine x={86} y={14} />
        <Tent x={8} y={22} color="#e0703a" dark="#7a2f14" />
        <Tent x={72} y={22} color="#3a9a8a" dark="#1d5a50" />
        <Fire x={44} y={34} />
        <Smoke x={47} y={32} />
        <Thing art={FISH} palette={FISH_PALETTE} x={45} y={30} className="sa-bob" />
        <Hero id={first} x={26} y={28} className="sa-bob" />
        <Thing art={ROOK} palette={ROOK_PALETTE} x={56} y={28} flip />
        <Bubble x={14} y={16} text="Best day ever!" delay={1.2} />
      </>
    ),
  },
  alone: {
    caption: "Left behind",
    captions: true,
    draw: ({ first }) => (
      <>
        <Bands colors={DAY_SKY} y1={23} />
        <Sea y={22} h={26} color="#3a7fc0" light="#8cc4ef" />
        <polygon points="0,25 44,25 50,48 0,48" fill="#d9c08a" />
        <polygon points="0,27 40,27 45,48 0,48" fill="#5c8a3a" />
        <Pine x={2} y={12} />
        <Tent x={12} y={24} color="#e0703a" dark="#7a2f14" />
        {/* 1. Rook's phone rings. */}
        <Frame from={0} to={3.4}>
          <Tent x={26} y={24} color="#3a9a8a" dark="#1d5a50" />
          <Boat x={46} y={17} />
          <Thing art={ROOK} palette={ROOK_PALETTE} x={36} y={20} className="sa-hop" />
          <Zzz x={20} y={24} />
          <Bang x={74} y={9} text="RING!" delay={0.3} />
          <Bubble x={36} y={11} text="Uh-oh!" delay={1.6} />
          <Caption text="Early next morning..." />
        </Frame>
        {/* 2. Rook sails off in a rush, and the phone slips over the side. */}
        <Frame from={3.4} to={8.6}>
          <rect x={28} y={33} width={10} height={2} fill="#7aa25a" />
          <Zzz x={20} y={24} />
          <g className="sa-sail-away" style={{ animationDelay: "3.6s" }}>
            <Boat x={46} y={17}>
              <Thing art={ROOK} palette={ROOK_PALETTE} x={50} y={22} s={0.6} />
            </Boat>
          </g>
          <g className="sa-phone-drop" style={{ animationDelay: "2.8s" }}>
            <Thing art={PHONE} palette={PHONE_PALETTE} x={70} y={31} />
          </g>
          <circle className="sa-splash" style={{ animationDelay: "2.8s" }} cx={71.5} cy={39} r={3} fill="none" stroke="#ffffff" strokeWidth={0.6} />
          <Word x={64} y={46} text="plop" delay={5.8} size={2.6} />
          <Caption text="Rook rushes off..." />
        </Frame>
        {/* 3. Alone. */}
        <Frame from={8.6}>
          <rect x={28} y={33} width={10} height={2} fill="#7aa25a" />
          <rect className="sa-vanish" style={{ animationDelay: "11s" }} x={89} y={21} width={2} height={1} fill="#5a3a22" />
          <Hero id={first} x={27} y={21} className="sa-look-a" />
          <Hero id={first} x={27} y={21} flip className="sa-look-b" />
          <Frame from={8.6} to={11}>
            <Bubble x={6} y={11} text="Rook...?" delay={9} />
          </Frame>
          <Gloom x={30} y={14} delay={11} />
          <Tears x={27} y={21} delay={11.5} />
          <Caption text="Alone." />
        </Frame>
      </>
    ),
  },
  explore: {
    caption: "Water on every side.",
    captions: true,
    draw: ({ first }) => (
      <>
        <Bands colors={DAY_SKY} y1={16} />
        <rect x={0} y={15} width={96} height={2} fill="#6f9a6a" />
        <Sea y={17} h={31} color="#3a7fc0" light="#8cc4ef" />
        <ellipse cx={48} cy={38} rx={30} ry={7} fill="#d9c08a" />
        <ellipse cx={48} cy={37} rx={25} ry={5} fill="#5c8a3a" />
        <Pine x={28} y={22} />
        <Pine x={62} y={23} />
        <Frame from={0} to={6}>
          <g className="sa-pace">
            <Hero id={first} x={40} y={21} className="sa-bob" />
          </g>
          <Bubble x={42} y={9} text="Hello? Anyone?" delay={1} />
          <Caption text="Water on every side." />
        </Frame>
        <Frame from={6}>
          <Hero id={first} x={40} y={22} />
          <Bubble x={36} y={5} text="How do I get home?" delay={6.4} />
          <Gloom x={43} y={15} delay={7.4} />
          <Tears x={40} y={22} delay={7.8} />
          <Caption text="No way home." />
        </Frame>
      </>
    ),
  },
  sharp: {
    caption: "Ouch!",
    draw: ({ first }) => (
      <>
        <Bands colors={DAY_SKY} y1={19} />
        <Sea y={18} h={9} color="#3a7fc0" light="#8cc4ef" />
        <rect x={0} y={26} width={96} height={22} fill="#ecd59c" />
        {[
          [10, 32],
          [24, 44],
          [70, 36],
          [84, 42],
          [60, 46],
        ].map(([x, y]) => (
          <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#c9ad6a" />
        ))}
        <Thing art={SHELL} palette={SHELL_PALETTE} x={52} y={40} />
        <Hero id={first} x={38} y={24} className="sa-hop" />
        <Bang x={70} y={14} text="OUCH!" delay={0.3} />
      </>
    ),
  },
  chased: {
    caption: "Run!",
    draw: ({ first }) => (
      <>
        <Bands colors={DAY_SKY} y1={31} />
        <rect x={0} y={30} width={96} height={18} fill="#5c8a3a" />
        {[2, 5, 8, 11, 84, 87, 90, 93].map((x, i) => (
          <rect key={x} x={x} y={18 + (i % 3) * 2} width={1.5} height={14} fill="#3e6a2a" />
        ))}
        <g className="sa-run">
          <g className="sa-flap-a">
            <Thing art={GOOSE_DOWN} palette={GOOSE_PALETTE} x={0} y={26} />
          </g>
          <g className="sa-flap-b">
            <Thing art={GOOSE_UP} palette={GOOSE_PALETTE} x={0} y={26} />
          </g>
          <Hero id={first} x={24} y={22} className="sa-hop" />
        </g>
        <Bang x={70} y={13} text="HONK!" delay={0.2} />
      </>
    ),
  },
  pole: {
    caption: "Snap!",
    draw: ({ first }) => {
      const line = (from: [number, number], to: [number, number]) => {
        const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
        return Array.from({ length: steps }, (_, i) => (
          <rect key={i} x={Math.round(from[0] + ((to[0] - from[0]) * i) / steps)} y={Math.round(from[1] + ((to[1] - from[1]) * i) / steps)} width={1} height={1} fill="#8a5a2b" />
        ));
      };
      return (
        <>
          <Bands colors={DAY_SKY} y1={25} />
          <Sea y={24} h={24} color="#3a7fc0" light="#8cc4ef" />
          <polygon points="0,26 36,26 42,48 0,48" fill="#d9c08a" />
          <polygon points="0,28 32,28 37,48 0,48" fill="#5c8a3a" />
          <Hero id={first} x={12} y={16} />
          <g className="sa-vanish" style={{ animationDelay: "1.8s" }}>
            {line([26, 26], [50, 10])}
            <line x1={50} y1={10} x2={58} y2={30} stroke="#ffffff" strokeWidth={0.3} />
          </g>
          <g className="sa-pop" style={{ animationDelay: "1.8s" }}>
            {line([26, 26], [36, 19])}
            {line([36, 19], [40, 27])}
            <line x1={40} y1={27} x2={52} y2={33} stroke="#ffffff" strokeWidth={0.3} />
          </g>
          <g className="sa-leap">
            <Thing art={FISH} palette={FISH_PALETTE} x={56} y={29} />
          </g>
          <Bang x={70} y={13} text="CRACK!" delay={1.8} />
          <Gloom x={15} y={9} delay={3.4} />
          <Tears x={12} y={16} delay={3.8} />
          <Word x={2} y={46} text="grumble..." delay={4.4} size={2.6} color="#ffd28a" />
        </>
      );
    },
  },
  night: {
    caption: "Alone, hungry and sad.",
    captions: true,
    draw: ({ first }) => (
      <>
        <Bands colors={["#0b1026", "#141a3a", "#1d2750"]} y1={23} />
        {[
          [8, 4],
          [20, 10],
          [33, 3],
          [45, 12],
          [58, 6],
          [66, 15],
          [90, 4],
          [72, 2],
          [14, 17],
          [52, 18],
          [88, 16],
          [28, 15],
        ].map(([x, y], i) => (
          <rect key={i} className="sa-twinkle" style={{ animationDelay: `${(i % 5) * 0.4}s` }} x={x} y={y} width={1} height={1} fill="#fff6c8" />
        ))}
        <circle cx={80} cy={8} r={4} fill="#f4f0d0" />
        <circle cx={82} cy={7} r={3.6} fill="#0f1530" />
        <Sea y={22} h={6} color="#1c3354" light="#3a5a80" />
        <rect x={0} y={27} width={96} height={21} fill="#1f3a26" />
        <Tent x={6} y={18} color="#5a3a2a" dark="#2a1a12" />
        <g className="sa-flame-a">
          <rect x={52} y={40} width={6} height={1} fill="#d6453a" />
          <rect x={54} y={39} width={2} height={1} fill="#f08a2a" />
        </g>
        <g className="sa-flame-b">
          <rect x={52} y={40} width={6} height={1} fill="#a83a2a" />
          <rect x={53} y={39} width={1} height={1} fill="#f08a2a" />
        </g>
        <rect x={51} y={41} width={8} height={1} fill="#3a2a1a" />
        {/* 1. Hungry and crying by the embers. */}
        <Frame from={0} to={4.5}>
          <Hero id={first} x={32} y={26} />
          <Tears x={32} y={26} delay={0.6} />
          <Word x={44} y={47} text="grumble..." delay={1.6} size={2.6} color="#ffd28a" />
          <Caption text="Alone, hungry and sad." />
        </Frame>
        {/* 2. Wishing for home. */}
        <Frame from={4.5} to={9}>
          <Hero id={first} x={32} y={26} />
          <Tears x={32} y={26} delay={4.5} />
          <Thought x={52} y={8} w={30} h={15} delay={4.8}>
            <g transform="translate(57 10) scale(0.5)">
              <House x={2} y={0} wall="#e8d8b8" roof="#b5443b" />
            </g>
            <rect x={73} y={12} width={2} height={2} fill="#e04a6a" />
            <rect x={76} y={12} width={2} height={2} fill="#e04a6a" />
            <rect x={73} y={14} width={5} height={2} fill="#e04a6a" />
            <rect x={74} y={16} width={3} height={1} fill="#e04a6a" />
          </Thought>
          <Caption text="Wishing for home." />
        </Frame>
        {/* 3. Asleep at last. */}
        <Frame from={9}>
          <Hero id={first} x={32} y={32} lie />
          <Zzz x={46} y={30} />
          <Caption text="Asleep at last." />
        </Frame>
      </>
    ),
  },
  dawn: {
    caption: "Before sunrise, on the lake...",
    draw: ({ second }) => (
      <>
        <Bands colors={DAWN_SKY} y1={23} />
        <g className="sa-sunrise">
          <circle cx={20} cy={22} r={6} fill="#ffe08a" />
        </g>
        <polygon points="70,23 78,18 90,19 96,23" fill="#3a3a5a" />
        <Sea y={22} h={26} color="#3d6fa0" light="#9fc4e8" />
        <g className="sa-glide">
          <Boat x={30} y={14}>
            <Thing art={GRAN} palette={GRAN_PALETTE} x={31} y={18} s={0.7} />
            <Hero id={second} x={46} y={18} s={0.7} />
          </Boat>
        </g>
        <Bubble x={58} y={9} text="Got one!" delay={3} />
      </>
    ),
  },
  smoke: {
    caption: "Somebody's camp?",
    draw: ({ second }) => (
      <>
        <Bands colors={DAY_SKY} y1={21} />
        <Sea y={20} h={10} color="#3a7fc0" light="#8cc4ef" />
        {[48, 56, 64, 72, 80, 88].map((x, i) => (
          <Pine key={x} x={x} y={12 + (i % 2) * 2} />
        ))}
        <Smoke x={70} y={10} />
        <rect x={0} y={28} width={96} height={20} fill="#e2c98e" />
        <rect x={13} y={20} width={1} height={14} fill="#5a3a22" />
        <rect x={14} y={22} width={2} height={10} fill="#ffffff" />
        <polygon points="2,33 26,33 23,38 5,38" fill="#8a5a2b" stroke="#2b2321" strokeWidth={0.5} />
        <Thing art={GRAN} palette={GRAN_PALETTE} x={24} y={24} />
        <Hero id={second} x={44} y={24} />
        <Bang x={60} y={20} text="!" delay={0.6} />
        <Bubble x={46} y={4} text="Who's there?" delay={1.4} />
      </>
    ),
  },
  camper: {
    caption: "A sleeping stranger.",
    draw: ({ first, second }) => (
      <>
        <Bands colors={DAY_SKY} y1={27} />
        {[0, 12, 70, 82, 90].map((x) => (
          <Pine key={x} x={x} y={10} />
        ))}
        <rect x={0} y={26} width={96} height={22} fill="#5c8a3a" />
        <Tent x={4} y={18} color="#e0703a" dark="#7a2f14" />
        <Fire x={40} y={34} out />
        <Smoke x={43} y={36} />
        <rect x={52} y={44} width={7} height={1} fill="#8a5a2b" />
        <rect x={60} y={42} width={4} height={1} fill="#8a5a2b" />
        <Hero id={first} x={22} y={32} lie />
        <Zzz x={34} y={30} />
        <g className="sa-enter">
          <Hero id={second} x={64} y={24} flip />
          <Thing art={FISH} palette={FISH_PALETTE} x={60} y={33} flip />
        </g>
      </>
    ),
  },
  breakfast: {
    caption: "Breakfast for two.",
    draw: ({ first, second }) => (
      <>
        <Bands colors={["#f5a46b", "#ffc98a", "#ffe3b0", "#fff1d6"]} y1={21} />
        <Sea y={20} h={8} color="#3a7fc0" light="#8cc4ef" />
        <g transform="translate(70 4) scale(0.7)">
          <Boat x={0} y={12} />
        </g>
        <rect x={0} y={27} width={96} height={21} fill="#5c8a3a" />
        <rect x={0} y={27} width={96} height={2} fill="#d9c08a" />
        <Fire x={44} y={34} />
        <Smoke x={47} y={32} />
        <Thing art={FISH} palette={FISH_PALETTE} x={45} y={30} className="sa-bob" />
        <Hero id={first} x={24} y={26} className="sa-bob" />
        <Hero id={second} x={58} y={26} flip className="sa-bob" />
        <Bubble x={4} y={14} text="Thank you!" delay={0.8} />
        <Bubble x={50} y={8} text="Come with us!" delay={2.4} />
      </>
    ),
  },
  rook: {
    caption: "Back home...",
    draw: ({ first, second }) => (
      <>
        <Bands colors={DAY_SKY} y1={32} />
        <House x={4} y={12} wall="#e8d8b8" roof="#b5443b" />
        <House x={36} y={14} wall="#cfe0e8" roof="#4a78c2" />
        <House x={68} y={12} wall="#f0e0e8" roof="#6a5a9e" />
        <rect x={0} y={32} width={96} height={16} fill="#9a9aa2" />
        <rect x={0} y={32} width={96} height={2} fill="#c8c8d0" />
        <Hero id={first} x={6} y={22} />
        <Hero id={second} x={22} y={22} />
        <Thing art={ROOK} palette={ROOK_PALETTE} x={66} y={22} flip className="sa-bob" />
        <rect className="sa-pop" style={{ animationDelay: "1.4s" }} x={82} y={22} width={1} height={2} fill="#7fd0ff" />
        <Bubble x={46} y={10} text="Oops, sorry!" delay={0.8} />
      </>
    ),
  },
};

export function hasStoryArt(scene: string): boolean {
  return scene in PANELS;
}

/** A scene's comic panel, or nothing for scenes without one. */
export function StoryArt({ scene, first, second }: { scene: string; first: HeroId | null; second: HeroId | null }) {
  const [take, setTake] = useState(0);
  const panel = PANELS[scene];
  if (!panel) return null;
  return (
    <figure className="story-art relative overflow-hidden border-4 border-black bg-black">
      <svg key={`${scene}-${take}`} viewBox="0 0 96 48" className="block w-full" shapeRendering="crispEdges" role="img" aria-label={panel.caption}>
        {panel.draw({ first, second })}
        {!panel.captions && <Caption text={panel.caption} />}
      </svg>
      <button
        type="button"
        onClick={() => setTake((t) => t + 1)}
        className="absolute bottom-1 right-1 border-2 border-black bg-white/80 px-1 text-[13px] leading-none text-ink hover:bg-white"
        aria-label="Play the picture again"
        title="Play again"
      >
        ↻
      </button>
    </figure>
  );
}

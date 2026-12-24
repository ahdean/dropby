"use client";

import { useId, type ReactNode } from "react";
import { SpriteGroup } from "@/components/mara/PixelArt";
import type { Sprite } from "@/components/mara/sprites";
import { withBuild, type Look } from "@/lib/adventure/looks";
import { granSmall, lookSmall, rookSmall } from "../hero-art";
import { FISH, FISH_PALETTE, GOOSE_DOWN, GOOSE_PALETTE, GOOSE_UP, PHONE, PHONE_PALETTE, SHELL, SHELL_PALETTE } from "../story-sprites";
import { A } from "./engine";

/**
 * The world of the story, in world units (about 600 × 300): the hometown on
 * the far left shore with its dock, mountains along the horizon, the lake,
 * and the island in it: a beach cove on its west side where boats land, the
 * camp in a clearing, a rocky hill with a tall peak in the east, pines and
 * birches, berry bushes, the reeds with the goose's nest on the south shore,
 * and a beach on the east side. Everything the films move is drawn by the
 * pieces further down (Hero, Boat…), placed by tracks.
 */

export const SPOT = {
  dock: { x: 150, y: 131 },
  cove: { x: 314, y: 215 },
  camp: { x: 424, y: 210 },
  tent1: { x: 398, y: 206 },
  tent2: { x: 452, y: 206 },
  fire: { x: 424, y: 214 },
  peak: { x: 522, y: 129 },
  east: { x: 566, y: 205 },
  beach: { x: 350, y: 244 },
  nest: { x: 452, y: 256 },
  street: { x: 40, y: 121 },
};

export type Time = "day" | "morning" | "afternoon" | "sunset" | "night" | "dawn";

const SKY: Record<Time, string[]> = {
  day: ["#5aa8e6", "#72b6ec", "#8cc6f2", "#a8d6f6", "#c4e4fa"],
  morning: ["#7ab8ea", "#9ccbf0", "#bfdff6", "#dcecf6", "#f4f0dc"],
  afternoon: ["#6aaee6", "#90c2ec", "#c8d8e4", "#f0d6a8", "#f7c88a"],
  sunset: ["#3b3a7a", "#6a4a8f", "#b4607e", "#e8825a", "#f7c46a"],
  night: ["#060a1c", "#0b1128", "#111a3a", "#18244c", "#1e2c58"],
  dawn: ["#2e3170", "#5a4a8a", "#b0668a", "#f0a06a", "#ffd28a"],
};
const WATER: Record<Time, [string, string]> = {
  day: ["#3a80c4", "#8cc4ef"],
  morning: ["#4a8ccc", "#a8d4f2"],
  afternoon: ["#3f7fb8", "#f0d6a8"],
  sunset: ["#3a5f98", "#f0a070"],
  night: ["#13284a", "#2e4a74"],
  dawn: ["#3d5f98", "#f4b48a"],
};
const MOUNTAIN: Record<Time, [string, string]> = {
  day: ["#8aa0b8", "#a8bccc"],
  morning: ["#94a8c0", "#b4c4d4"],
  afternoon: ["#9a9cb0", "#c0b8b8"],
  sunset: ["#5a4a78", "#7a5a88"],
  night: ["#1a2240", "#232c50"],
  dawn: ["#5a5a88", "#8a7090"],
};

const night = (t: Time) => t === "night";

/** Little deterministic randomness for scattering things. */
const scatter = (seed: number) => {
  let a = seed;
  return () => {
    a = (a * 9301 + 49297) % 233280;
    return a / 233280;
  };
};

function StarField() {
  const rnd = scatter(7);
  const stars = Array.from({ length: 110 }, () => [rnd() * 1500 - 500, rnd() * 400 - 300, rnd()] as const);
  return (
    <>
      {stars.map(([x, y, k], i) => (
        <rect key={i} className={i % 3 === 0 ? "sa-twinkle" : undefined} style={i % 3 === 0 ? { animationDelay: `${(i % 7) * 0.3}s` } : undefined} x={x} y={y} width={k > 0.85 ? 1.6 : 1} height={k > 0.85 ? 1.6 : 1} fill="#fff6c8" />
      ))}
    </>
  );
}

const Moon = () => (
  <>
    <circle cx={470} cy={26} r={9} fill="#f4f0d0" />
    <circle cx={475} cy={22} r={8} fill={SKY.night[1]} />
  </>
);

/** Stars and the moon, to fade in over a scene as night falls (on top of a dark wash). */
export function NightSky({ id }: { id: string }) {
  return (
    <A id={id}>
      <g opacity={0.9}>
        <StarField />
      </g>
      <Moon />
    </A>
  );
}

function Sky({ time }: { time: Time }) {
  const bands = SKY[time];
  const top = -320;
  const bottom = 113;
  const h = (bottom - top) / bands.length;
  return (
    <>
      {bands.map((c, i) => (
        <rect key={i} x={-700} y={top + i * h} width={2000} height={h + 1} fill={c} />
      ))}
      {(time === "night" || time === "dawn" || time === "sunset") && (
        <g opacity={time === "night" ? 1 : time === "dawn" ? 0.4 : 0.25}>
          <StarField />
        </g>
      )}
      {time === "night" && <Moon />}
      {time === "day" || time === "morning" ? <circle cx={time === "day" ? 470 : 640} cy={time === "day" ? 46 : 84} r={12} fill="#fff1a0" /> : null}
      {time === "afternoon" && <circle cx={520} cy={78} r={12} fill="#ffe08a" />}
      {time === "dawn" && (
        <A id="sun">
          <circle cx={640} cy={104} r={18} fill="#ffb86a" opacity={0.5} />
          <circle cx={640} cy={104} r={13} fill="#ffd27a" />
        </A>
      )}
      {time === "sunset" && <circle cx={540} cy={110} r={16} fill="#ffcf6a" />}
    </>
  );
}

function Clouds({ time }: { time: Time }) {
  if (night(time)) return null;
  const tint = time === "sunset" || time === "dawn" ? "#f6c8b0" : "#ffffff";
  const clouds: [number, number, number][] = [
    [-80, 40, 1.2],
    [80, 18, 0.9],
    [250, 52, 1.1],
    [420, 22, 1.3],
    [600, 46, 1],
    [760, 26, 0.8],
  ];
  return (
    <>
      {clouds.map(([x, y, s], i) => (
        <g key={i} className="sa-drift" style={{ animationDelay: `${-i * 7}s` }}>
          <ellipse cx={x} cy={y} rx={18 * s} ry={6 * s} fill={tint} opacity={0.9} />
          <ellipse cx={x - 9 * s} cy={y + 2 * s} rx={10 * s} ry={5 * s} fill={tint} opacity={0.9} />
          <ellipse cx={x + 10 * s} cy={y - 3 * s} rx={11 * s} ry={6 * s} fill={tint} opacity={0.9} />
        </g>
      ))}
    </>
  );
}

function Birds({ time }: { time: Time }) {
  if (night(time)) return null;
  return (
    <>
      {[0, 1].map((f) => (
        <g key={f} className="sa-fly" style={{ animationDelay: `${-f * 13}s` }}>
          {[0, 1, 2, 3].map((b) => (
            <polyline
              key={b}
              points={`${b * 7 - 3},${f * 14 + 30 + (b % 2) * 3} ${b * 7},${f * 14 + 32 + (b % 2) * 3} ${b * 7 + 3},${f * 14 + 30 + (b % 2) * 3}`}
              fill="none"
              stroke="#2b2321"
              strokeWidth={0.7}
            />
          ))}
        </g>
      ))}
    </>
  );
}

function Mountains({ time }: { time: Time }) {
  const [far, near] = MOUNTAIN[time];
  const peaks: string[] = [];
  const snow: ReactNode[] = [];
  for (let i = 0, x = -700; x <= 1300; x += 55, i++) {
    const y = 112 - (24 + 30 * Math.abs(Math.sin(i * 1.7)) + 12 * Math.abs(Math.sin(i * 0.6)));
    peaks.push(`${x},${y}`);
    if (y < 72 && !night(time)) snow.push(<polygon key={i} points={`${x},${y} ${x - 7},${y + 8} ${x + 7},${y + 8}`} fill="#f4f6fa" />);
  }
  const hills: string[] = [];
  for (let i = 0, x = -700; x <= 1300; x += 30, i++) hills.push(`${x},${112 - (8 + 6 * Math.abs(Math.sin(i * 2.3)))}`);
  return (
    <>
      <polygon points={`-700,113 ${peaks.join(" ")} 1300,113`} fill={far} />
      {snow}
      <polygon points={`-700,113 ${hills.join(" ")} 1300,113`} fill={near} opacity={0.9} />
    </>
  );
}

function Lake({ time }: { time: Time }) {
  const [color, light] = WATER[time];
  const id = `waves${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <>
      <defs>
        <pattern id={id} width={34} height={18} patternUnits="userSpaceOnUse">
          <rect x={0} y={4} width={8} height={0.8} fill={light} />
          <rect x={17} y={13} width={8} height={0.8} fill={light} />
        </pattern>
      </defs>
      <rect x={-700} y={112} width={2000} height={600} fill={color} />
      <rect x={-700} y={113} width={2000} height={1.2} fill={light} opacity={0.5} />
      <g className="sa-waves">
        <rect x={-700} y={116} width={2006} height={600} fill={`url(#${id})`} opacity={0.75} />
      </g>
      {/* lily pads, a buoy, a far-off sailboat */}
      {[
        [285, 248],
        [292, 255],
        [586, 230],
        [420, 278],
        [430, 282],
        [214, 196],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={3.5} ry={1.6} fill="#4f8a3a" />
      ))}
      {[
        [250, 232, 0],
        [520, 290, 2.5],
        [210, 160, 4.5],
        [640, 250, 1.2],
      ].map(([x, y, d], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="sa-jump" style={{ animationDelay: `${d}s` }}>
            <SpriteGroup art={FISH} palette={FISH_PALETTE} />
          </g>
        </g>
      ))}
      <rect x={240} y={262} width={3} height={4} fill="#d6453a" />
      <rect x={240} y={264} width={3} height={1} fill="#ffffff" />
      <g className="sa-drift" style={{ animationDuration: "70s" }}>
        <polygon points="700,124 712,124 710,127 702,127" fill="#5a3a22" />
        <polygon points="706,113 706,123 712,123" fill="#ffffff" />
      </g>
    </>
  );
}

function House({ x, y, wall, roof, w = 24, h = 18 }: { x: number; y: number; wall: string; roof: string; w?: number; h?: number }) {
  return (
    <>
      <rect x={x} y={y - h} width={w} height={h} fill={wall} stroke="#2b2321" strokeWidth={0.5} />
      <polygon points={`${x - 2},${y - h} ${x + w / 2},${y - h - 10} ${x + w + 2},${y - h}`} fill={roof} stroke="#2b2321" strokeWidth={0.5} />
      <rect x={x + w / 2 - 2.5} y={y - 8} width={5} height={8} fill="#5a3a22" />
      <rect x={x + 3} y={y - h + 4} width={5} height={4} fill="#ffe8a8" stroke="#2b2321" strokeWidth={0.3} />
      <rect x={x + w - 8} y={y - h + 4} width={5} height={4} fill="#ffe8a8" stroke="#2b2321" strokeWidth={0.3} />
      <rect x={x + w - 7} y={y - h - 8} width={3} height={6} fill="#7a4a3a" />
    </>
  );
}

function Hometown({ time }: { time: Time }) {
  return (
    <>
      {/* the far shore: a sandy edge, then grass */}
      <polygon points="-700,101 30,102 95,108 136,120 166,134 171,151 155,180 121,209 74,239 -700,254" fill={night(time) ? "#3a3a34" : "#d9c08a"} />
      <polygon points="-700,103 30,104 95,110 128,122 154,134 158,150 143,175 112,201 66,229 -700,244" fill={night(time) ? "#1d3324" : "#5c8a3a"} />
      <polygon points="-700,150 60,160 100,190 40,220 -700,230" fill={night(time) ? "#203a28" : "#679a42"} opacity={0.8} />
      {/* fields and a fence south of town */}
      {[-200, -150, -100, -50].map((x, i) => (
        <rect key={x} x={x} y={150 + (i % 2) * 6} width={40} height={22} fill={night(time) ? "#2a3a22" : ["#a8b84a", "#8aa83a", "#c8b85a", "#9ab848"][i]} opacity={0.85} />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={-210 + i * 14} y={146} width={1} height={4} fill="#8a5a2b" />
      ))}
      <rect x={-210} y={147} width={184} height={0.8} fill="#8a5a2b" />
      {/* the street */}
      <rect x={-700} y={118} width={840} height={6} fill={night(time) ? "#2a2a30" : "#a8a49a"} />
      {Array.from({ length: 40 }, (_, i) => (
        <rect key={i} x={-300 + i * 11} y={120.6} width={4} height={0.6} fill={night(time) ? "#3a3a40" : "#c8c4ba"} />
      ))}
      <House x={-110} y={117} wall="#e8d8b8" roof="#b5443b" />
      <House x={-80} y={117} wall="#cfe0e8" roof="#4a78c2" w={26} h={20} />
      <House x={-48} y={117} wall="#f0e0e8" roof="#6a5a9e" />
      <House x={-18} y={117} wall="#f3e6c8" roof="#4f8a3a" w={26} />
      {/* the church */}
      <rect x={14} y={89} width={12} height={28} fill="#e8e4dc" stroke="#2b2321" strokeWidth={0.5} />
      <polygon points="12,89 20,72 28,89" fill="#6a6a72" stroke="#2b2321" strokeWidth={0.5} />
      <circle cx={20} cy={96} r={2.4} fill="#f2c94c" />
      <House x={34} y={117} wall="#e8d8b8" roof="#c9603a" w={26} h={20} />
      <House x={66} y={117} wall="#d8e8c8" roof="#b5443b" />
      {/* lamp posts and trees */}
      {[-60, 0, 60].map((x) => (
        <g key={x}>
          <rect x={x} y={106} width={1} height={12} fill="#2b2321" />
          <rect x={x - 1} y={104} width={3} height={3} fill={night(time) ? "#ffe08a" : "#f4f0dc"} />
        </g>
      ))}
      {[-130, 96].map((x) => (
        <g key={x}>
          <rect x={x + 3} y={108} width={2} height={9} fill="#5a3a22" />
          <circle cx={x + 4} cy={104} r={7} fill="#3f7a32" />
        </g>
      ))}
      {/* the dock */}
      <rect x={140} y={128} width={46} height={3} fill="#8a5a2b" stroke="#2b2321" strokeWidth={0.3} />
      {[146, 156, 166, 176, 184].map((x) => (
        <rect key={x} x={x} y={130} width={1.5} height={5} fill="#5a3a22" />
      ))}
      <rect x={176} y={124} width={3} height={4} fill="#c08a55" />
      <rect x={160} y={125} width={4} height={3} fill="#6a8aa8" />
      {[-100, -40, 44].map((x, i) => (
        <g key={x} transform={`translate(${x + 18} ${86 - (i % 2) * 2})`}>
          <rect className="sa-smoke" x={0} y={0} width={2} height={2} fill="#d8d8d8" />
          <rect className="sa-smoke" style={{ animationDelay: "-1.5s" }} x={0} y={0} width={2} height={2} fill="#d8d8d8" />
        </g>
      ))}
    </>
  );
}

function Pine({ x, y, s = 1, time }: { x: number; y: number; s?: number; time: Time }) {
  const dark = night(time) ? "#14301c" : "#2f5a2a";
  const light = night(time) ? "#1c3c24" : "#3f7236";
  return (
    <>
      <rect x={x - 1.5 * s} y={y - 5 * s} width={3 * s} height={5 * s} fill="#4a3420" />
      <polygon points={`${x},${y - 30 * s} ${x + 7 * s},${y - 18 * s} ${x - 7 * s},${y - 18 * s}`} fill={dark} />
      <polygon points={`${x},${y - 24 * s} ${x + 10 * s},${y - 10 * s} ${x - 10 * s},${y - 10 * s}`} fill={dark} />
      <polygon points={`${x},${y - 17 * s} ${x + 12 * s},${y - 4 * s} ${x - 12 * s},${y - 4 * s}`} fill={dark} />
      <polygon points={`${x},${y - 24 * s} ${x - 10 * s},${y - 10 * s} ${x - 4 * s},${y - 10 * s}`} fill={light} />
      <polygon points={`${x},${y - 17 * s} ${x - 12 * s},${y - 4 * s} ${x - 5 * s},${y - 4 * s}`} fill={light} />
    </>
  );
}

function Birch({ x, y, time }: { x: number; y: number; time: Time }) {
  return (
    <>
      <rect x={x - 1.5} y={y - 20} width={3} height={20} fill="#f0ece4" />
      {[4, 9, 14].map((d) => (
        <rect key={d} x={x - 1.5} y={y - d} width={2} height={0.8} fill="#2b2321" />
      ))}
      <circle cx={x} cy={y - 24} r={8} fill={night(time) ? "#24442a" : "#7ab858"} />
      <circle cx={x - 5} cy={y - 20} r={5} fill={night(time) ? "#24442a" : "#8cc66a"} />
    </>
  );
}

function Island({ time, tents, fire }: { time: Time; tents: number; fire: "lit" | "out" | "embers" | "none" }) {
  const n = night(time);
  const sand = n ? "#4a4436" : "#e2c98e";
  const grass = n ? "#1f3a26" : "#5c8a3a";
  const grass2 = n ? "#244430" : "#679a42";
  const pines: [number, number, number][] = [
    [342, 182, 1],
    [358, 172, 1.2],
    [380, 162, 1],
    [400, 156, 0.9],
    [448, 156, 1.1],
    [470, 163, 1.2],
    [490, 172, 1],
    [350, 238, 1],
    [372, 246, 1.1],
    [488, 246, 1.2],
    [510, 236, 1],
    [532, 218, 0.9],
    [470, 250, 0.9],
    [432, 160, 0.8],
  ];
  return (
    <>
      {/* shallows, beach, grass */}
      <polygon points="292,206 304,178 330,156 368,141 420,132 472,134 520,145 556,164 576,194 570,226 546,250 504,266 450,272 392,268 344,258 310,238" fill={n ? "#1c3a5a" : "#5aa0d8"} opacity={0.7} />
      <polygon points="300,205 312,180 335,160 370,146 420,138 470,140 515,150 548,168 565,195 560,222 538,244 500,258 450,264 395,260 350,250 318,232" fill={sand} />
      <polygon points="312,204 322,182 342,165 374,152 420,145 468,147 510,156 540,172 554,195 549,219 530,238 495,250 450,255 398,251 356,242 328,226" fill={grass} />
      <ellipse cx={380} cy={200} rx={30} ry={10} fill={grass2} />
      <ellipse cx={470} cy={222} rx={26} ry={9} fill={grass2} />
      {/* the camp clearing and the path from the cove */}
      <ellipse cx={424} cy={209} rx={36} ry={12} fill={n ? "#3a3a2a" : "#b8a46a"} opacity={0.75} />
      {Array.from({ length: 22 }, (_, i) => (
        <rect key={i} x={318 + i * 4.6} y={213 + Math.sin(i / 3) * 2} width={3.4} height={1.6} fill={n ? "#3a3a2a" : "#c4ac70"} />
      ))}
      {/* the rocky hill and its peak */}
      <polygon points="496,196 503,172 513,152 521,128 529,131 539,154 548,180 546,197" fill={n ? "#3a3a44" : "#8a8a92"} />
      <polygon points="521,128 529,131 539,154 548,180 546,197 526,197 524,160" fill={n ? "#2e2e36" : "#6a6a72"} />
      <polygon points="505,182 512,176 518,184" fill={n ? "#4a4a54" : "#a8a8b0"} />
      {/* rocks, shells, driftwood */}
      {[
        [322, 236, 3],
        [548, 214, 2.5],
        [304, 200, 2],
        [560, 186, 3],
        [420, 262, 2],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.7} fill={n ? "#3a3a44" : "#9a9aa2"} />
      ))}
      <rect x={526} y={240} width={14} height={2.5} fill="#8a6a4a" />
      <g transform="translate(345 243)">
        <SpriteGroup art={SHELL} palette={SHELL_PALETTE} />
      </g>
      <g transform="translate(358 250)">
        <SpriteGroup art={SHELL} palette={SHELL_PALETTE} />
      </g>
      {/* reeds and the goose's nest */}
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i}>
          <rect x={428 + i * 3} y={246 - (i % 3) * 2} width={0.8} height={12 + (i % 3) * 2} fill={n ? "#2a3a20" : "#5a7a32"} />
          {i % 2 === 0 && <rect x={427.6 + i * 3} y={244 - (i % 3) * 2} width={1.6} height={3} fill="#7a4a22" />}
        </g>
      ))}
      <ellipse cx={SPOT.nest.x} cy={SPOT.nest.y + 1} rx={7} ry={2.5} fill="#8a6a3a" />
      <ellipse cx={SPOT.nest.x - 2} cy={SPOT.nest.y} rx={1.4} ry={1} fill="#fffaf0" />
      <ellipse cx={SPOT.nest.x + 1.5} cy={SPOT.nest.y} rx={1.4} ry={1} fill="#fffaf0" />
      {/* berry bushes and flowers */}
      {[
        [340, 222],
        [458, 238],
        [505, 214],
        [395, 176],
      ].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y} rx={6} ry={4} fill={n ? "#1c3a22" : "#3f7a32"} />
          <rect x={x - 3} y={y - 1} width={1.2} height={1.2} fill="#d6453a" />
          <rect x={x + 1} y={y - 2} width={1.2} height={1.2} fill="#d6453a" />
          <rect x={x + 2} y={y + 1} width={1.2} height={1.2} fill="#d6453a" />
        </g>
      ))}
      {!n &&
        Array.from({ length: 24 }, (_, i) => {
          const rnd = scatter(i + 3);
          return <rect key={i} x={330 + rnd() * 210} y={170 + rnd() * 70} width={1} height={1} fill={["#ffffff", "#f2c94c", "#e89ab0"][i % 3]} />;
        })}
      {/* trees: pines behind, birches */}
      {pines.map(([x, y, s], i) => (
        <Pine key={i} x={x} y={y} s={s} time={time} />
      ))}
      <Birch x={392} y={238} time={time} />
      <Birch x={520} y={206} time={time} />
      {/* the camp */}
      {tents >= 1 && (
        <A id="tent1">
          <Tent x={SPOT.tent1.x} y={SPOT.tent1.y} color="#e0703a" dark="#7a2f14" />
        </A>
      )}
      {tents >= 2 && (
        <A id="tent2">
          <Tent x={SPOT.tent2.x} y={SPOT.tent2.y} color="#3a9a8a" dark="#1d5a50" />
        </A>
      )}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={SPOT.fire.x - 6 + Math.cos(i) * 6} y={SPOT.fire.y + 1 + Math.sin(i) * 2.4} width={2.4} height={1.6} fill="#7a7a84" />
      ))}
      {fire !== "none" && <Fire x={SPOT.fire.x} y={SPOT.fire.y} state={fire} />}
    </>
  );
}

function Tent({ x, y, color, dark }: { x: number; y: number; color: string; dark: string }) {
  return (
    <>
      <polygon points={`${x - 13},${y} ${x},${y - 18} ${x + 13},${y}`} fill={color} stroke="#2b2321" strokeWidth={0.6} />
      <polygon points={`${x},${y - 12} ${x + 4},${y} ${x - 4},${y}`} fill={dark} />
      <rect x={x - 0.4} y={y - 21} width={0.8} height={4} fill="#5a3a22" />
    </>
  );
}

/** A campfire: lit (two flame shapes taking turns, smoke), embers, or out (ashes and a wisp). */
export function Fire({ x, y, state }: { x: number; y: number; state: "lit" | "out" | "embers" }) {
  return (
    <g>
      <rect x={x - 5} y={y - 1} width={10} height={1.6} fill={state === "lit" ? "#7a4a22" : "#5a5a5a"} />
      <rect x={x - 4} y={y + 0.5} width={8} height={1.4} fill={state === "lit" ? "#5a3418" : "#444"} />
      {state === "lit" && (
        <>
          <g className="sa-flame-a">
            <rect x={x - 3} y={y - 5} width={6} height={4} fill="#f08a2a" />
            <rect x={x - 1} y={y - 8} width={2} height={3} fill="#f08a2a" />
            <rect x={x - 1} y={y - 4} width={2} height={3} fill="#ffd84d" />
          </g>
          <g className="sa-flame-b">
            <rect x={x - 4} y={y - 4} width={7} height={3} fill="#f08a2a" />
            <rect x={x + 1} y={y - 7} width={1.5} height={3} fill="#f08a2a" />
            <rect x={x - 2.5} y={y - 6} width={1.5} height={2} fill="#f08a2a" />
            <rect x={x - 1} y={y - 3} width={2} height={2} fill="#ffd84d" />
          </g>
        </>
      )}
      {state === "embers" && (
        <>
          <rect className="sa-flame-a" x={x - 3} y={y - 1.6} width={6} height={1} fill="#d6453a" />
          <rect className="sa-flame-b" x={x - 2} y={y - 1.6} width={4} height={1} fill="#f08a2a" />
        </>
      )}
      <g transform={`translate(${x - 1} ${y - 9})`}>
        {[0, -1, -2].map((d) => (
          <rect key={d} className="sa-smoke" style={{ animationDelay: `${d}s` }} x={0} y={0} width={2} height={2} fill="#d8d8d8" opacity={state === "lit" ? 0.9 : 0.5} />
        ))}
      </g>
    </g>
  );
}

/** The whole backdrop for a time of day, with the camp as the scene needs it. */
export function World({ time, tents = 1, fire = "out" }: { time: Time; tents?: number; fire?: "lit" | "out" | "embers" | "none" }) {
  return (
    <>
      <Sky time={time} />
      <Clouds time={time} />
      <Mountains time={time} />
      <Birds time={time} />
      <Lake time={time} />
      <Hometown time={time} />
      <Island time={time} tents={tents} fire={fire} />
    </>
  );
}

/** A wash over the whole world (for evening falling, or night): placed under the camera. */
export function Wash({ id, color }: { id: string; color: string }) {
  return (
    <A id={id}>
      <rect x={-700} y={-400} width={2000} height={1200} fill={color} />
    </A>
  );
}

// --- People and things that move ---------------------------------------------------------

/** How big people are in the world (their pictures are 16 pixels; this makes them about 10 units tall). */
const SIZE = 0.65;
/** People are 29 × 53 pixels: about 45 of them the person, the rest headroom for hats and a little under their feet. This makes them about 11 units tall. */
const PERSON = 11 / 45;
const UNDER_FEET = 1.5;
/** Where a standing person's head is, above their feet. */
const HEAD = -45 * PERSON;

function Sprite16({ art, palette, size = SIZE, under = 0 }: { art: Sprite; palette: Record<string, string>; size?: number; under?: number }) {
  return (
    <g transform={`scale(${size}) translate(${-art.width / 2} ${under - art.height})`}>
      <SpriteGroup art={art} palette={palette} />
    </g>
  );
}

type Who = "hero" | "rook" | "gran";
/** The players' characters as the children they are in this chapter: the same faces and clothes on a small, plain build. */
const asChild = (hero: Look): Look => ({ ...withBuild(hero, hero.body === "f" ? "f.petite" : "m.young"), ...(hero.body === "f" ? { chest: "f.slight" } : {}) });
const look = (who: Who, hero?: Look | null) => (who === "hero" ? lookSmall(hero ? asChild(hero) : null) : who === "rook" ? rookSmall() : granSmall());

/**
 * Someone in the world, standing on (0, 0): their track `id` moves them;
 * `id.pose` turns, lifts or lays them down, along with what they're `holding`,
 * without turning the speech bubbles and such in `children`.
 */
export function Actor({ id, who, hero, holding, children }: { id: string; who: Who | "goose"; hero?: Look | null; holding?: ReactNode; children?: ReactNode }) {
  let body: ReactNode;
  if (who === "goose")
    body = (
      <>
        <g className="sa-flap-a">
          <Sprite16 art={GOOSE_DOWN} palette={GOOSE_PALETTE} />
        </g>
        <g className="sa-flap-b">
          <Sprite16 art={GOOSE_UP} palette={GOOSE_PALETTE} />
        </g>
      </>
    );
  else {
    const { art, palette } = look(who, hero);
    body = <Sprite16 art={art} palette={palette} size={PERSON} under={UNDER_FEET} />;
  }
  return (
    <A id={id}>
      <A id={`${id}.pose`}>
        {body}
        {holding}
      </A>
      {children}
    </A>
  );
}

/** Someone sitting in a boat, `x` along it; shown by their track. Speech for them goes in `children`. */
export function Seat({ id, x, who, hero, children }: { id: string; x: number; who: Who; hero?: Look | null; children?: ReactNode }) {
  const { art, palette } = look(who, hero);
  return (
    <A id={id}>
      <g transform={`translate(${x} -1)`}>
        <Sprite16 art={art} palette={palette} size={PERSON * 0.85} under={UNDER_FEET} />
        {children}
      </g>
    </A>
  );
}

/** A sailboat, its hull's middle on (0, 0); seats go in `children`. Rook's is small and red-striped, Gran's bigger, with a yellow sail. */
export function Boat({ id, kind, children }: { id: string; kind: "rook" | "gran"; children?: ReactNode }) {
  const big = kind === "gran";
  const w = big ? 40 : 30;
  return (
    <A id={id}>
      <rect x={-0.6} y={big ? -32 : -26} width={1.2} height={big ? 32 : 26} fill="#5a3a22" />
      <polygon points={big ? "1.5,-31 1.5,-4 20,-4" : "1.5,-25 1.5,-4 15,-4"} fill={big ? "#f2c94c" : "#ffffff"} stroke="#2b2321" strokeWidth={0.5} />
      {!big && <rect x={1.5} y={-12} width={8.5} height={1.4} fill="#d6453a" />}
      {big && <polygon points="-1,-31 -1,-8 -12,-8" fill="#f4f0dc" stroke="#2b2321" strokeWidth={0.4} />}
      {children}
      <polygon points={`${-w / 2},-2 ${w / 2},-2 ${w / 2 - 5},4 ${-w / 2 + 5},4`} fill={big ? "#3a5a8a" : "#8a5a2b"} stroke="#2b2321" strokeWidth={0.6} />
      <rect x={-w / 2 + 3} y={-0.8} width={w - 6} height={0.8} fill={big ? "#f4f0dc" : "#c08a55"} />
      <rect x={-w / 2 - 4} y={4} width={w + 8} height={0.8} fill="#ffffff" opacity={0.5} />
    </A>
  );
}

/** A fish or a phone, lying on (0, 0). */
export function Thing({ id, kind }: { id: string; kind: "fish" | "phone" }) {
  return <A id={id}>{kind === "fish" ? <Sprite16 art={FISH} palette={FISH_PALETTE} size={0.9} /> : <Sprite16 art={PHONE} palette={PHONE_PALETTE} size={0.9} />}</A>;
}

/** A fishing rod in someone's hands, its line in the water ahead of them. `bend` tracks the rod bending. */
export function Rod({ id, broken }: { id: string; broken?: boolean }) {
  return (
    <A id={id}>
      {broken ? (
        <>
          <line x1={1.5} y1={-4} x2={5} y2={-7.5} stroke="#8a5a2b" strokeWidth={0.8} />
          <rect x={4.5} y={-8} width={1.2} height={1.2} fill="#f4e0b0" />
        </>
      ) : (
        <>
          <line x1={1.5} y1={-4} x2={11} y2={-12} stroke="#8a5a2b" strokeWidth={0.8} />
          <line x1={11} y1={-12} x2={13} y2={1} stroke="#e8e8e8" strokeWidth={0.25} />
          <rect x={12.3} y={0.4} width={1.4} height={1.2} fill="#d6453a" />
        </>
      )}
    </A>
  );
}

/** A sock tied round a sore foot. */
export function Sock({ id }: { id: string }) {
  return (
    <A id={id}>
      <rect x={-4} y={-1.6} width={2.8} height={1.6} fill="#ffffff" stroke="#2b2321" strokeWidth={0.2} />
      <rect x={-4} y={-1} width={2.8} height={0.4} fill="#d6453a" />
    </A>
  );
}

// --- Speech ------------------------------------------------------------------------------

const FS = 2.4;

/** A speech bubble above whoever it's inside, its tail pointing down at their head; shown by its track. */
export function Say({ id, text, dx = 0, dy = 0 }: { id: string; text: string; dx?: number; dy?: number }) {
  const w = text.length * FS + 4;
  const y = HEAD - 9.5 + dy;
  return (
    <A id={id}>
      <g className="film-crisp" transform={`translate(${dx} 0)`}>
        <polygon points={`-1.8,${y + 6} 1.8,${y + 6} ${Math.max(-4, Math.min(4, -dx))},${y + 8.6}`} fill="#ffffff" stroke="#2b2321" strokeWidth={0.4} />
        <rect x={-w / 2} y={y} width={w} height={6.6} rx={1.2} fill="#ffffff" stroke="#2b2321" strokeWidth={0.45} />
        <rect x={-1.5} y={y + 5.6} width={3} height={1} fill="#ffffff" />
        <text className="font-display" x={0} y={y + 4.6} fontSize={FS} textAnchor="middle" fill="#2b2321">
          {text}
        </text>
      </g>
    </A>
  );
}

/** A comic sound ("OUCH!") in a jagged burst above someone. */
export function Bang({ id, text, dy = 0 }: { id: string; text: string; dy?: number }) {
  const rx = text.length * 1.7 + 4;
  const ry = 5;
  const cy = HEAD - 7 + dy;
  const points = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    const r = i % 2 === 0 ? 1 : 0.66;
    return `${(Math.cos(a) * rx * r).toFixed(1)},${(cy + Math.sin(a) * ry * r).toFixed(1)}`;
  }).join(" ");
  return (
    <A id={id}>
      <g className="sa-shake film-crisp">
        <polygon points={points} fill="#ffe14d" stroke="#2b2321" strokeWidth={0.45} />
        <text className="font-display" x={0} y={cy + 1.2} fontSize={2.8} textAnchor="middle" fill="#d6453a">
          {text}
        </text>
      </g>
    </A>
  );
}

/** A thought bubble beside someone's head, with a little picture of home and a heart. */
export function ThinkOfHome({ id }: { id: string }) {
  return (
    <A id={id}>
      <g transform={`translate(0 ${HEAD})`}>
        <circle cx={4} cy={-1} r={0.8} fill="#ffffff" stroke="#2b2321" strokeWidth={0.3} />
        <circle cx={6.5} cy={-3.5} r={1.3} fill="#ffffff" stroke="#2b2321" strokeWidth={0.3} />
        <rect x={7} y={-18} width={28} height={14} rx={5} fill="#ffffff" stroke="#2b2321" strokeWidth={0.5} />
        <rect x={11} y={-13} width={10} height={6.5} fill="#e8d8b8" stroke="#2b2321" strokeWidth={0.3} />
        <polygon points="10,-13 16,-16.6 22,-13" fill="#b5443b" />
        <rect x={15} y={-9.4} width={2} height={2.9} fill="#5a3a22" />
        <rect x={24} y={-14} width={2.4} height={2.4} fill="#e04a6a" />
        <rect x={27.2} y={-14} width={2.4} height={2.4} fill="#e04a6a" />
        <rect x={24} y={-12} width={5.6} height={2.4} fill="#e04a6a" />
        <rect x={25} y={-9.8} width={3.6} height={1.4} fill="#e04a6a" />
      </g>
    </A>
  );
}

/** A little rain cloud over someone's head. */
export function Gloom({ id }: { id: string }) {
  return (
    <A id={id}>
      <g transform={`translate(0 ${HEAD - 4})`}>
        <rect x={-3.5} y={-2} width={7} height={1.6} fill="#6a6f7a" />
        <rect x={-5} y={-1} width={10} height={2.4} fill="#6a6f7a" />
        {[-3, 0, 3].map((dx, i) => (
          <rect key={dx} className="sa-rain" style={{ animationDelay: `${i * 0.25}s` }} x={dx} y={2} width={0.5} height={1.4} fill="#7fb3e0" />
        ))}
      </g>
    </A>
  );
}

/** Tears running down someone's face. */
export function Tears({ id }: { id: string }) {
  return (
    <A id={id}>
      <rect className="sa-tear" x={-3} y={HEAD + 5} width={0.8} height={1.4} fill="#7fd0ff" />
      <rect className="sa-tear" style={{ animationDelay: "0.7s" }} x={2} y={HEAD + 5} width={0.8} height={1.4} fill="#7fd0ff" />
    </A>
  );
}

/** "z z z" rising from someone asleep. */
export function Sleep({ id }: { id: string }) {
  return (
    <A id={id}>
      <g className="film-crisp">
      {[0, 0.8, 1.6].map((d) => (
        <text key={d} className="sa-zzz font-display" style={{ animationDelay: `${d}s` }} x={3} y={HEAD} fontSize={2.8} fill="#ffffff" stroke="#2b2321" strokeWidth={0.3} paintOrder="stroke">
          z
        </text>
      ))}
      </g>
    </A>
  );
}

/** A heart popping up between two friends. */
export function Heart({ id }: { id: string }) {
  return (
    <A id={id}>
      <g transform={`translate(-3 ${HEAD - 8})`}>
        <rect x={0} y={0} width={2.4} height={2.4} fill="#e04a6a" />
        <rect x={3.2} y={0} width={2.4} height={2.4} fill="#e04a6a" />
        <rect x={0} y={2} width={5.6} height={2.4} fill="#e04a6a" />
        <rect x={1} y={4.2} width={3.6} height={1.4} fill="#e04a6a" />
      </g>
    </A>
  );
}

/** Smoke rising from a campfire, thick enough to see from far off. */
export function SmokeColumn({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <A id={id}>
      <g transform={`translate(${x} ${y})`}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} className="sa-plume" style={{ animationDelay: `${-i * 0.8}s` }}>
            <circle cx={0} cy={0} r={2.4} fill="#e4e4e4" opacity={0.85} />
          </g>
        ))}
      </g>
    </A>
  );
}

/** A splash ring where something fell in the water. */
export function Splash({ id }: { id: string }) {
  return (
    <A id={id}>
      <ellipse cx={0} cy={0} rx={4} ry={1.4} fill="none" stroke="#ffffff" strokeWidth={0.6} />
      <rect x={-2} y={-3} width={0.8} height={2} fill="#ffffff" />
      <rect x={1.4} y={-3.4} width={0.8} height={2.2} fill="#ffffff" />
    </A>
  );
}

/** The fishing pole, snapped in two, lying by the camp. */
export function BrokenPole({ x, y }: { x: number; y: number }) {
  return (
    <>
      <line x1={x} y1={y} x2={x + 7} y2={y - 1.4} stroke="#8a5a2b" strokeWidth={0.8} />
      <line x1={x + 8} y1={y + 0.6} x2={x + 15} y2={y + 1.8} stroke="#8a5a2b" strokeWidth={0.8} />
      <rect x={x + 6.6} y={y - 2} width={1.2} height={1.2} fill="#f4e0b0" />
    </>
  );
}

/** A fish cooking on a stick over the fire. */
export function Cooking({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <A id={id}>
      <line x1={x - 7} y1={y + 2} x2={x + 2} y2={y - 8} stroke="#8a5a2b" strokeWidth={0.7} />
      <g transform={`translate(${x - 2} ${y - 7}) rotate(-48) scale(0.65)`}>
        <SpriteGroup art={FISH} palette={FISH_PALETTE} />
      </g>
    </A>
  );
}

/** A shell lying in the sand. */
export function ShellPic({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x - 3} ${y - 4})`}>
      <SpriteGroup art={SHELL} palette={SHELL_PALETTE} />
    </g>
  );
}

/** A warm glow round a fire, for the dark. */
export function Glow({ id, x, y }: { id: string; x: number; y: number }) {
  return (
    <A id={id}>
      <circle cx={x} cy={y - 2} r={15} fill="#ff9a30" opacity={0.1} />
      <circle cx={x} cy={y - 2} r={8} fill="#ffb040" opacity={0.16} />
    </A>
  );
}

/** A shooting star streaking across the sky (its track moves it). */
export function ShootingStar({ id }: { id: string }) {
  return (
    <A id={id}>
      <line x1={0} y1={0} x2={9} y2={-4} stroke="#fff6c8" strokeWidth={0.6} opacity={0.6} />
      <rect x={-0.6} y={-0.6} width={1.4} height={1.4} fill="#ffffff" />
    </A>
  );
}

import type { CSSProperties, ReactNode } from "react";
import { ANIMS, backgroundOf, swatchOf, type EventStyle } from "@/lib/event-style";

/**
 * The background of an event's page: a colour, a gradient, a repeated pixel
 * picture, an animated pixel scene, the event's own picture blurred, or a
 * gradient with things moving over it; and on top of any of them, an emoji
 * floating up if one was chosen. Fills its nearest positioned parent (the
 * page), behind everything. The moving things are placed from a fixed seed,
 * so the page looks the same each time; with "reduce motion" on they stay
 * still (globals.css, "ev-").
 */
export function EventBackground({
  style,
  pictureSrc,
  seed,
  className = "fixed inset-0",
}: {
  style: EventStyle;
  /** The event's cover picture, for the "cover" background. */
  pictureSrc: string | null;
  seed: string;
  className?: string;
}) {
  const bg = backgroundOf(style, Boolean(pictureSrc), seed);
  const swatch = swatchOf(bg);
  const pixel = bg.kind === "pattern" || bg.kind === "scene";
  return (
    <div
      aria-hidden="true"
      className={`event-bg pointer-events-none overflow-hidden ${className}`}
      style={{ background: swatch?.css ?? "#1b1b2f", imageRendering: pixel ? "pixelated" : undefined }}
    >
      {bg.kind === "cover" && pictureSrc && (
        // eslint-disable-next-line @next/next/no-img-element -- the event's own picture, softened into a backdrop
        <img src={pictureSrc} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover blur-[26px] brightness-[0.8] saturate-150" />
      )}
      {bg.kind === "anim" && <Effect name={ANIMS.find((a) => a.id === bg.id)?.effect ?? "confetti"} seed={seed} />}
      {style.emoji && <EmojiFloat emoji={style.emoji} seed={seed} />}
    </div>
  );
}

/** Whether light writing reads best on this background (for things drawn straight onto it). */
export function backgroundIsDark(style: EventStyle, hasPicture: boolean, seed: string): boolean {
  const bg = backgroundOf(style, hasPicture, seed);
  return bg.kind === "cover" ? true : (swatchOf(bg)?.dark ?? true);
}

function random(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const PARTY = ["#ff5d8f", "#ffd23f", "#3bceac", "#5e9bff", "#ff8c42", "#c77dff", "#ffffff"];

/** One moving thing: where it starts, how long one trip takes, and how far into it the page opens. */
function piece(r: () => number, base: number, spread: number) {
  return {
    left: `${(r() * 100).toFixed(1)}%`,
    top: `${(r() * 100).toFixed(1)}%`,
    duration: `${(base + r() * spread).toFixed(1)}s`,
    delay: `-${(r() * (base + spread)).toFixed(1)}s`,
  };
}

function P({ className, at, style, children }: { className: string; at: ReturnType<typeof piece>; style?: CSSProperties; children?: ReactNode }) {
  return (
    <span
      className={`ev-p ${className}`}
      style={{ left: at.left, ["--y" as string]: at.top, animationDuration: at.duration, animationDelay: at.delay, ...style }}
    >
      {children}
    </span>
  );
}

const BALLOON = (
  <svg viewBox="0 0 7 11" width="100%" height="100%" shapeRendering="crispEdges">
    <path d="M2 0h3v1h1v1h1v4h-1v1h-1v1h-3v-1h-1v-1h-1v-4h1v-1h1z" fill="currentColor" />
    <path d="M1 2h1v2h-1z" fill="#fff" opacity=".7" />
    <path d="M3 8h1v3h-1z" fill="#8a8a8a" />
  </svg>
);
const HEART = (
  <svg viewBox="0 0 7 6" width="100%" height="100%" shapeRendering="crispEdges">
    <path d="M1 0h2v1h1v-1h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-2h1z" fill="currentColor" />
    <path d="M1 1h1v1h-1z" fill="#fff" opacity=".8" />
  </svg>
);
const SPARK = (
  <svg viewBox="0 0 7 7" width="100%" height="100%" shapeRendering="crispEdges">
    <path d="M3 0h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z" fill="currentColor" />
  </svg>
);
const CLOUD = (
  <svg viewBox="0 0 16 6" width="100%" height="100%" shapeRendering="crispEdges">
    <path d="M5 0h4v1h2v1h3v1h2v3h-16v-2h1v-1h2v-2h2z" fill="#fff" />
  </svg>
);

function Effect({ name, seed }: { name: string; seed: string }) {
  const r = random(`${name}:${seed}`);
  const list = (count: number, make: (i: number) => ReactNode) => Array.from({ length: count }, (_, i) => make(i));
  switch (name) {
    case "confetti":
      return list(44, (i) => {
        const w = 4 + Math.round(r() * 5);
        return <P key={i} className="ev-fall ev-spin" at={piece(r, 6, 8)} style={{ width: w, height: Math.round(w * 0.6), background: PARTY[i % PARTY.length] }} />;
      });
    case "balloons":
      return list(16, (i) => {
        const size = 22 + Math.round(r() * 22);
        return (
          <P key={i} className="ev-rise" at={piece(r, 12, 10)} style={{ width: size, height: Math.round(size * 1.57), color: PARTY[i % 6] }}>
            <span className="ev-sway block h-full w-full">{BALLOON}</span>
          </P>
        );
      });
    case "stars":
      return (
        <>
          {list(70, (i) => {
            const s = r() < 0.15 ? 3 : 2;
            return <P key={i} className="ev-twinkle ev-still" at={piece(r, 2, 4)} style={{ width: s, height: s, background: "#fff" }} />;
          })}
          <span className="ev-p ev-shoot" style={{ top: "12%", left: "70%" }} />
        </>
      );
    case "snow":
      return list(60, (i) => {
        const s = 2 + Math.round(r() * 4);
        return (
          <P key={i} className="ev-fall" at={piece(r, 9, 10)} style={{ width: s, height: s }}>
            <span className="ev-sway block h-full w-full bg-white" />
          </P>
        );
      });
    case "bubbles":
      return list(26, (i) => {
        const s = 8 + Math.round(r() * 26);
        return <P key={i} className="ev-rise ev-wobble" at={piece(r, 8, 10)} style={{ width: s, height: s }} />;
      });
    case "hearts":
      return list(24, (i) => {
        const s = 14 + Math.round(r() * 20);
        return (
          <P key={i} className="ev-rise" at={piece(r, 9, 8)} style={{ width: s, height: Math.round(s * 0.86), color: ["#ff3e6c", "#ff7aa2", "#ffffff", "#d61f69"][i % 4] }}>
            <span className="ev-sway block h-full w-full">{HEART}</span>
          </P>
        );
      });
    case "fireflies":
      return list(30, (i) => <P key={i} className="ev-wander ev-still" at={piece(r, 5, 6)} style={{ width: 4, height: 4 }} />);
    case "clouds":
      return list(9, (i) => {
        const w = 90 + Math.round(r() * 120);
        return <P key={i} className="ev-drift" at={piece(r, 45, 40)} style={{ width: w, height: Math.round(w * 0.375), top: `${(r() * 85).toFixed(0)}%` }}>{CLOUD}</P>;
      });
    case "sparkles":
      return list(34, (i) => {
        const s = 8 + Math.round(r() * 16);
        return <P key={i} className="ev-twinkle ev-still" at={piece(r, 2, 3)} style={{ width: s, height: s, color: ["#fff6c7", "#ffffff", "#ffd23f"][i % 3] }}>{SPARK}</P>;
      });
    case "disco":
      return list(9, (i) => {
        const s = 120 + Math.round(r() * 140);
        return <P key={i} className="ev-sweep ev-still" at={piece(r, 6, 6)} style={{ width: s, height: s, background: `radial-gradient(circle, ${PARTY[i % 6]}aa 0%, transparent 65%)` }} />;
      });
    default:
      return null;
  }
}

/** Any emoji, floating up the page. */
function EmojiFloat({ emoji, seed }: { emoji: string; seed: string }) {
  const r = random(`emoji:${emoji}:${seed}`);
  return (
    <>
      {Array.from({ length: 18 }, (_, i) => {
        const size = 22 + Math.round(r() * 26);
        return (
          <P key={i} className="ev-rise" at={piece(r, 10, 10)} style={{ fontSize: size, lineHeight: 1 }}>
            <span className="ev-sway block">{emoji}</span>
          </P>
        );
      })}
    </>
  );
}

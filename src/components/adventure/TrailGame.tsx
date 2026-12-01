"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { TrailMap, WorldOfJourneys } from "./TrailMap";
import { JOURNEYS, buy, choose, createTrail, forage, moveOn, rest, setPace, setRations, trailScore, travel, type JourneyId, type Trail } from "@/lib/adventure/trail";

/** Each journey's look: sky, land (or sea), and what travels. */
const SCENES: Record<JourneyId, { sky: string; land: string; traveller: string; scenery: string[] }> = {
  oregon: { sky: "linear-gradient(#9fd2f2, #d8ecf4)", land: "#a8b85a", traveller: "🐂🛞", scenery: ["🌾", "🌵", "⛰️", "🌲", "🦬"] },
  silk: { sky: "linear-gradient(#f2c48a, #fbe6c0)", land: "#d8b26a", traveller: "🐫🐫", scenery: ["🏜️", "🌴", "⛰️", "🕌", "🐪"] },
  voyage: { sky: "linear-gradient(#1f3a6a, #4a7ab0)", land: "#2a6a9a", traveller: "⛵", scenery: ["🌊", "⭐", "🐬", "☁️", "🐋"] },
};

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <span className="relative inline-block h-3 w-20 border-2 border-black bg-panel-2 align-middle" aria-hidden="true">
      <span className="absolute inset-y-0 left-0" style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%`, background: color }} />
    </span>
  );
}

/**
 * The Long Road on screen: pick a journey, then travel on, rest or find
 * food, decide what to do when things happen, and read about each landmark.
 */
export function TrailGame({ onDone, onBack, note, busy }: { onDone: (score: number) => void; onBack: () => void; note: string | null; busy: boolean }) {
  const [trail, setTrail] = useState<Trail | null>(null);
  const reported = useRef(false);

  useEffect(() => {
    if (trail?.over && !reported.current) {
      reported.current = true;
      onDone(trailScore(trail));
    }
  }, [trail, onDone]);

  const back = (
    <Button size="sm" variant="dark" icon="left" onClick={onBack}>
      Training
    </Button>
  );

  if (!trail) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          {back}
          <span className="ml-auto text-[16px] text-ink-dim">🐪 The Long Road · trains 🛡️ Resilient and ⭐ Ambition</span>
        </div>
        <WorldOfJourneys />
        <p className="text-ink-dim">Lead a journey from history. Keep everyone fed (and watered), choose when to push hard and when to rest, decide what to do when things go wrong, and learn about each place you pass.</p>
        <ul className="grid gap-2">
          {(Object.keys(JOURNEYS) as JourneyId[]).map((id) => {
            const j = JOURNEYS[id];
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => {
                    reported.current = false;
                    setTrail(createTrail(id));
                  }}
                  className="slot flex w-full items-center gap-3 px-3 py-3 text-left hover:bg-panel-3"
                >
                  <span className="text-[34px]" aria-hidden="true">
                    {j.emoji}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-ink">
                      {j.name} <span className="text-[15px] text-ink-dim">· {j.year}</span>
                    </span>
                    <span className="block text-[15px] text-ink-dim">{j.route}</span>
                    <span className="block text-[14px] text-ink-faint">{j.blurb}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const j = JOURNEYS[trail.journey];
  const scene = SCENES[trail.journey];
  const here = j.landmarks[trail.reached];
  const progress = trail.distance / j.total;
  const busyTurn = Boolean(trail.event || trail.landmark || trail.over);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {back}
        <span className="text-ink">
          {j.emoji} {j.name}
        </span>
        <span className="ml-auto text-[16px] text-ink-dim">
          Day {trail.day} · {Math.round(trail.distance)} of {j.total} {j.unit}
        </span>
      </div>

      {/* The road so far, with its landmarks. */}
      <div className="relative h-28 overflow-hidden border-4 border-black" style={{ background: scene.sky }} aria-hidden="true">
        <div className="absolute inset-x-0 bottom-0 h-10" style={{ background: scene.land }} />
        {scene.scenery.map((s, i) => (
          <span key={i} className="absolute bottom-7 text-[20px] opacity-80" style={{ left: `${((i * 23 + Math.floor(trail.distance / 60) * 7) % 100) - 4}%` }}>
            {s}
          </span>
        ))}
        <div className="absolute inset-x-2 bottom-2 h-1.5 bg-black/30" />
        {j.landmarks.map((m, i) => (
          <span
            key={m.name}
            title={m.name}
            className={`absolute bottom-1 h-3.5 w-1.5 border border-black ${i <= trail.reached ? "bg-locked" : "bg-white"}`}
            style={{ left: `calc(0.5rem + (100% - 1rem) * ${m.at / j.total})` }}
          />
        ))}
        <span className="absolute bottom-3 -translate-x-1/2 text-[26px] transition-[left] duration-700" style={{ left: `calc(0.5rem + (100% - 1rem) * ${progress})` }}>
          <span className="inline-block -scale-x-100">{scene.traveller}</span>
        </span>
      </div>

      {/* Where in the world. */}
      <TrailMap journey={trail.journey} distance={trail.distance} reached={trail.reached} traveller={j.emoji} />

      {/* How everyone's doing. */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[16px] text-ink">
        <span>
          ❤️ Health <Bar value={trail.health} max={100} color={trail.health < 35 ? "#e0584a" : "#40e081"} /> {trail.health}
        </span>
        <span>🍞 Food {trail.food} days</span>
        {j.water && <span>💧 Water {trail.water} days</span>}
        {j.money && (
          <span>
            🪙 {trail.money} {j.money}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2 text-[15px]">
        <span className="text-ink-dim">Pace:</span>
        {(["steady", "hard"] as const).map((p) => (
          <button key={p} type="button" aria-pressed={trail.pace === p} onClick={() => setTrail(setPace(trail, p))} className={`tile px-2 ${trail.pace === p ? "tile-locked" : "tile-dark"}`}>
            {p === "steady" ? "Steady" : "Push hard"}
          </button>
        ))}
        <span className="ml-2 text-ink-dim">Rations:</span>
        {(["full", "half"] as const).map((r) => (
          <button key={r} type="button" aria-pressed={trail.rations === r} onClick={() => setTrail(setRations(trail, r))} className={`tile px-2 ${trail.rations === r ? "tile-locked" : "tile-dark"}`}>
            {r === "full" ? "Full" : "Half"}
          </button>
        ))}
      </div>

      {/* What's happening now. */}
      {trail.landmark ? (
        <div className="slot space-y-2 px-3 py-3" aria-live="polite">
          <div className="font-display text-[11px] text-ink">📍 {trail.landmark.name}</div>
          <p className="text-[17px] leading-snug text-ink-dim">{trail.landmark.fact}</p>
          {trail.landmark.trade && j.price > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] text-ink-dim">A place to trade:</span>
              {[10, 20].map((d) => (
                <Button key={d} size="sm" variant="dark" disabled={trail.money < Math.ceil(d * j.price)} onClick={() => setTrail(buy(trail, d))}>
                  Buy {d} days{j.water ? " (food and water)" : ""} · {Math.ceil(d * j.price)} 🪙
                </Button>
              ))}
            </div>
          )}
          <Button variant="join" icon="right" onClick={() => setTrail(moveOn(trail))}>
            {trail.distance >= j.total ? "Journey's end" : "Continue"}
          </Button>
        </div>
      ) : trail.event ? (
        <div className="slot space-y-2 px-3 py-3" aria-live="polite">
          <p className="text-[18px] text-ink">{trail.event.text}</p>
          <div className="grid gap-2">
            {trail.event.choices.map((c, i) => (
              <button key={c.label} type="button" onClick={() => setTrail(choose(trail, i, Math.random))} className="tile tile-dark px-3 py-2 text-left text-[17px] text-ink">
                {c.label}
              </button>
            ))}
          </div>
        </div>
      ) : trail.over ? (
        <div className="slot space-y-2 px-3 py-3 text-center" aria-live="polite">
          <div className="text-[36px]" aria-hidden="true">
            {trail.arrived ? "🎉" : "🪦"}
          </div>
          <p className="font-display text-[12px] text-ink">{trail.arrived ? `You made it, on day ${trail.day}!` : `The journey ends after ${Math.round(trail.distance)} ${j.unit}.`}</p>
          <p className="text-ink-dim">
            {trail.reached} of {j.landmarks.length - 1} landmarks reached · score {trailScore(trail)}
          </p>
          <p className="text-[16px] text-ink-dim">{busy ? "Saving…" : (note ?? "")}</p>
          <div className="flex justify-center gap-2">
            <Button
              variant="join"
              onClick={() => {
                reported.current = false;
                setTrail(createTrail(trail.journey));
              }}
            >
              Try again
            </Button>
            <Button variant="dark" onClick={() => setTrail(null)}>
              Another journey
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button variant="join" icon="right" disabled={busyTurn} onClick={() => setTrail(travel(trail, Math.random))}>
            Travel on
          </Button>
          <Button variant="dark" disabled={busyTurn} onClick={() => setTrail(rest(trail))}>
            Rest 3 days
          </Button>
          <Button variant="dark" disabled={busyTurn} onClick={() => setTrail(forage(trail, Math.random))}>
            {j.forage.label}
          </Button>
          {here && <span className="self-center text-[15px] text-ink-faint">Last stop: {here.name}</span>}
        </div>
      )}

      {trail.log.length > 0 && (
        <ul className="space-y-0.5 text-[15px] text-ink-dim" aria-label="What's happened">
          {trail.log.map((line, i) => (
            <li key={`${trail.day}-${i}`} className={i === 0 ? "text-ink" : ""}>
              {line}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

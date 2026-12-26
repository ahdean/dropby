"use client";

import { useState } from "react";
import { effects, riskWords } from "@/lib/health/effects";

/** Two groups of 100 made-up people, to show what each measure says about the same gap. */
const PRESETS = [
  { label: "Common: 60 vs 30", a: 60, b: 30 },
  { label: "Rare: 2 vs 1", a: 2, b: 1 },
  { label: "Protects: 5 vs 10", a: 5, b: 10 },
  { label: "No difference", a: 20, b: 20 },
] as const;

const SICK = "var(--color-danger)";

/** 100 people, the ones who got it filled in. */
function People({ n, label }: { n: number; label: string }) {
  return (
    <svg viewBox="0 0 100 50" className="block w-full" role="img" aria-label={`${label}: ${n} of 100 people got it`}>
      {Array.from({ length: 100 }, (_, i) => {
        const [x, y] = [(i % 20) * 5 + 0.75, Math.floor(i / 20) * 10 + 0.8];
        // a head, then shoulders, arms and legs, in little squares
        const d = `M${x + 1} ${y}h1.5v1.7h-1.5z M${x} ${y + 2.2}h3.5v3h-0.7v3h-0.9v-2h-0.3v2h-0.9v-3h-0.7z`;
        return <path key={i} d={d} fill={i < n ? SICK : "none"} stroke={i < n ? SICK : "var(--color-ink-faint)"} strokeWidth={0.4} />;
      })}
    </svg>
  );
}

function Group({ label, n, onChange }: { label: string; n: number; onChange: (n: number) => void }) {
  return (
    <div className="space-y-1">
      <label className="block text-[14px] text-ink-dim">
        <span className="flex justify-between gap-2">
          <span>{label}</span>
          <span className="whitespace-nowrap tabular-nums text-ink">{n} of 100 got it</span>
        </span>
        <input type="range" min={1} max={99} value={n} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--color-locked)]" />
      </label>
      <People n={n} label={label} />
    </div>
  );
}

function Measure({ short, name, value, words, note }: { short: string; name: string; value: string; words: string; note: string }) {
  return (
    <div className="border-2 border-black bg-panel p-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] text-ink">
          {short} <span className="text-[13px] text-ink-dim">{name}</span>
        </span>
        <span className="text-[20px] tabular-nums text-ink">{value}</span>
      </div>
      <p className="text-[14px] leading-snug text-ink">{words}</p>
      <p className="text-[13px] leading-snug text-ink-dim">{note}</p>
    </div>
  );
}

const two = (x: number) => (x >= 100 ? Math.round(x).toLocaleString("en-US") : x.toFixed(2));

/** What RR, OR, HR and a difference in risk each say about the same two groups: move the sliders and watch them part. */
export function EffectDemo() {
  const [a, setA] = useState<number>(PRESETS[0].a);
  const [b, setB] = useState<number>(PRESETS[0].b);
  const e = effects(a / 100, b / 100);
  const points = Math.round(e.rd * 100);
  const per = Math.abs(100 / points);
  return (
    <div className="space-y-3 border-2 border-black bg-panel-2 p-2 sm:p-3">
      <div>
        <h4 className="text-[16px] text-ink">Try it: one gap, four numbers</h4>
        <p className="text-[14px] text-ink-dim">Made-up people: 100 who did something and 100 who didn&apos;t. Slide how many of each got ill.</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            aria-pressed={a === p.a && b === p.b}
            onClick={() => {
              setA(p.a);
              setB(p.b);
            }}
            className={`border-2 px-2 py-1 text-[14px] ${a === p.a && b === p.b ? "border-ink bg-panel text-ink" : "border-black bg-panel text-ink-dim"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Group label="Did it" n={a} onChange={setA} />
        <Group label="Didn't (the comparison)" n={b} onChange={setB} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2" aria-live="polite">
        <Measure short="RR" name="risk ratio" value={two(e.rr)} words={`${riskWords(e.rr)}.`} note={`${a}% ÷ ${b}%. The plainest one: how many times as likely.`} />
        <Measure
          short="OR"
          name="odds ratio"
          value={two(e.or)}
          words={a === b ? "Equal odds." : Math.abs(Math.log(e.or / e.rr)) < 0.05 ? "Almost the same as the RR, as it's rare." : "Further from 1 than the RR, as it's common."}
          note={`${a}:${100 - a} ÷ ${b}:${100 - b}. Times the odds, not times as likely.`}
        />
        <Measure short="HR" name="hazard ratio" value={two(e.hr)} words={a === b ? "Equally fast." : `Cases came ${e.hr > 1 ? "faster" : "slower"}: ${two(e.hr)} times the rate.`} note="At any moment, among those still well. Worked out as if the gap held steady throughout." />
        <Measure
          short="Difference"
          name="in risk"
          value={`${points > 0 ? "+" : points < 0 ? "−" : ""}${Math.abs(points)} point${Math.abs(points) === 1 ? "" : "s"}`}
          words={points === 0 ? "No one more or fewer." : `${Math.abs(points)} ${points > 0 ? "more" : "fewer"} in every 100 people.`}
          note={points === 0 ? "0 is no difference; for the ratios it's 1." : `One ${points > 0 ? "extra case" : "case spared"} for every ${Number(per.toFixed(1))} people (${points > 0 ? "number needed to harm" : "number needed to treat"}).`}
        />
      </div>
    </div>
  );
}

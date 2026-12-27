"use client";

import { useState } from "react";
import { Choice, SIDE_COLOUR, Source, Waiting, useData } from "./bits";
import { FOODS, OUTCOMES, loadEvidence, lower, num, side, type Curve } from "@/lib/health/nutrition";

const W = 340;
const H = 200;
const M = { l: 34, r: 12, t: 12, b: 34 };
/** Every chart's scale, so they can be compared: the widest interval in any of them fits. */
const LOW = 0.55;
const HIGH = 2.45;
const y = (v: number) => M.t + (H - M.t - M.b) * (1 - Math.log(v / LOW) / Math.log(HIGH / LOW));

const amount = (c: Curve, x: number) => `${x.toLocaleString("en-US")} ${x === 1 ? c.unit.replace(/s$/, "") : c.unit} ${c.time}`;

/** One curve: the published points with their 95% intervals, joined by straight lines. */
export function CurveChart({ curve: c, title }: { curve: Curve; title: string }) {
  const [at, setAt] = useState(c.p.length - 1);
  const max = c.p[c.p.length - 1][0];
  const x = (v: number) => M.l + ((W - M.l - M.r) * v) / max;
  const point = c.p[at];
  const isRef = !point[2];
  const lo = (p: Curve["p"][number]) => num(p[2] || p[1]);
  const hi = (p: Curve["p"][number]) => num(p[3] || p[1]);
  const last = c.p[c.p.length - 1];
  const colour = SIDE_COLOUR[side({ lo: last[2] || "1", hi: last[3] || "1" })];
  return (
    <figure className="min-w-0 border-2 border-black bg-panel p-2">
      <figcaption className="text-[15px] text-ink">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${title}: ${c.p.map((p) => `${amount(c, p[0])} ${p[1]}`).join(", ")}`}>
        {[0.6, 0.8, 1, 1.25, 1.6, 2].map((v) => (
          <g key={v}>
            <line x1={M.l} x2={W - M.r} y1={y(v)} y2={y(v)} stroke={v === 1 ? "var(--color-ink-faint)" : "var(--color-line)"} strokeWidth={1} />
            <text x={M.l - 5} y={y(v) + 4} textAnchor="end" className="fill-[var(--color-ink-faint)] text-[12px]">
              {v}
            </text>
          </g>
        ))}
        <path d={`M${c.p.map((p) => `${x(p[0])},${y(hi(p))}`).join("L")}L${[...c.p].reverse().map((p) => `${x(p[0])},${y(lo(p))}`).join("L")}Z`} fill={colour} opacity={0.2} />
        <path d={`M${c.p.map((p) => `${x(p[0])},${y(num(p[1]))}`).join("L")}`} fill="none" stroke="var(--color-ink)" strokeWidth={2} />
        {c.p.map((p, i) => (
          <g key={p[0]} onPointerEnter={() => setAt(i)} onClick={() => setAt(i)} className="cursor-pointer">
            <rect x={x(p[0]) - 13} y={0} width={26} height={H} fill="transparent" />
            <circle cx={x(p[0])} cy={y(num(p[1]))} r={i === at ? 6 : 4} fill="var(--color-ink)" stroke="var(--color-panel)" strokeWidth={2} />
          </g>
        ))}
        <text x={M.l} y={H - 18} className="fill-[var(--color-ink-faint)] text-[12px]">
          0
        </text>
        <text x={W - M.r} y={H - 18} textAnchor="end" className="fill-[var(--color-ink-faint)] text-[12px]">
          {amount(c, max)}
        </text>
      </svg>
      <p className="text-[14px] text-ink" aria-live="polite">
        {amount(c, point[0])}: {isRef ? "1.00, what the others are compared with" : `${c.m} ${point[1]} (95% CI ${point[2]} to ${point[3]})`}
      </p>
      <details className="text-[13px] text-ink-dim">
        <summary className="cursor-pointer">All the points</summary>
        <table className="mt-1 tabular-nums">
          <tbody>
            {c.p.map((p) => (
              <tr key={p[0]}>
                <td className="pr-3">{amount(c, p[0])}</td>
                <td>{p[2] ? `${p[1]} (${p[2]} to ${p[3]})` : `${p[1]} (reference)`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <p className="text-[13px]">
        <Source row={c} />
        <span className="text-ink-faint">, {c.where}</span>
      </p>
      {c.note && <p className="text-[13px] text-ink-dim">{c.note}</p>}
    </figure>
  );
}

export function CurveNotes() {
  return (
    <ul className="list-disc space-y-1 pl-5 text-[14px] text-ink-dim">
      <li>The points are the reviews&apos; own; the straight lines between them are ours. The band is the 95% interval.</li>
      <li>Where a curve bends depends partly on the method the review chose, and its far end rests on few people.</li>
      <li>Amounts come from questionnaires, which rank people better than they measure grams: read the shape, not the exact gram.</li>
    </ul>
  );
}

/** C. How much, not just whether. */
export function DoseCurves({ onFood }: { onFood: (id: string) => void }) {
  const ev = useData(loadEvidence);
  const [out, setOut] = useState("t2d");
  if (!ev) return <Waiting data={ev} />;
  const outs = [...new Set(ev.curves.map((c) => c.out))];
  const shown = ev.curves.filter((c) => out === "all" || c.out === out);
  return (
    <div className="space-y-2">
      <p className="text-[14px] text-ink-dim">
        🔭 One number per serving assumes each extra serving does the same. These curves don&apos;t: some links are used up by the first serving, and some turn round. We found {ev.curves.length} published with their points; most reviews only draw theirs. All share one
        scale, with lower risk towards the bottom.
      </p>
      <Choice options={[...outs.map((o) => [o, OUTCOMES[o]] as const), ["all", "All"] as const]} value={out} onChange={setOut} label="Disease" />
      <div className="grid gap-3 sm:grid-cols-2">
        {shown.map((c) => {
          const food = FOODS.find((f) => f.exps.includes(c.exp));
          return (
            <div key={`${c.exp}${c.name}${c.out}`} className="min-w-0 space-y-1">
              <CurveChart curve={c} title={`${c.name} and ${lower(OUTCOMES[c.out])}`} />
              {food && (
                <button type="button" onClick={() => onFood(food.id)} className="text-[13px] text-ink-dim underline decoration-dotted">
                  All the evidence on {lower(food.label)}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <CurveNotes />
    </div>
  );
}

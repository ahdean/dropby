"use client";

import { ratioText } from "@/lib/health/trials";

export interface ForestRow {
  key: string;
  /** What the row is (the trial and treatment), and a second line (the outcome, the counts). */
  label: string;
  sub?: string;
  est: number;
  lo: number;
  hi: number;
  /** Its share of the pooled estimate (0–1): sizes the square. */
  weight?: number;
}

export interface ForestSummary {
  label: string;
  sub?: string;
  est: number;
  lo: number;
  hi: number;
  /** A 95% prediction interval, drawn as a thin line through the diamond. */
  pi?: [number, number];
}

const TICKS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100];

/** The axis's ends: the ticks just outside the rows' intervals (kept between 0.01 and 100, always showing 0.5 to 2). */
export function axisRange(rows: readonly { lo: number; hi: number }[]): [number, number] {
  let lo = 0.5;
  let hi = 2;
  for (const r of rows) {
    if (Number.isFinite(r.lo) && r.lo > 0) lo = Math.min(lo, r.lo);
    if (Number.isFinite(r.hi)) hi = Math.max(hi, r.hi);
  }
  const a = [...TICKS].reverse().find((t) => t <= lo) ?? TICKS[0];
  const b = TICKS.find((t) => t >= hi) ?? TICKS[TICKS.length - 1];
  return [a, b];
}

/**
 * A forest plot: a row for each trial, its estimate (a square, bigger the more it counts in the pooled estimate) and 95%
 * confidence interval (the line), on a log scale with the line of no difference at 1; the pooled estimate as a diamond under
 * them. Tap a row to pick it.
 */
export function ForestPlot({
  rows,
  summary,
  measure,
  left,
  right,
  picked,
  onPick,
}: {
  rows: readonly ForestRow[];
  /** The pooled estimates under the rows (one, or one a subgroup). */
  summary?: ForestSummary | readonly ForestSummary[] | null;
  measure: string;
  /** What each side of 1 means ("Fewer had it on the treatment", "More had it on the treatment"). */
  left: string;
  right: string;
  picked?: string | null;
  onPick?: (key: string) => void;
}) {
  const summaries: readonly ForestSummary[] = !summary ? [] : Array.isArray(summary) ? summary : [summary as ForestSummary];
  const [a, b] = axisRange([...rows, ...summaries, ...summaries.flatMap((s) => (s.pi ? [{ lo: s.pi[0], hi: s.pi[1] }] : []))]);
  const span = Math.log(b) - Math.log(a);
  const x = (v: number) => Math.min(100, Math.max(0, (100 * (Math.log(Math.max(v, 1e-9)) - Math.log(a))) / span));
  const ticks = TICKS.filter((t) => t >= a && t <= b);
  const maxW = Math.max(...rows.map((r) => r.weight ?? 0), 1e-9);
  const cell = "relative h-5";
  const grid = "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,42%)_auto]";

  const bar = (r: { est: number; lo: number; hi: number }, square?: number) => (
    <>
      <div className="absolute inset-y-0 w-px bg-line" style={{ left: `${x(1)}%` }} aria-hidden="true" />
      <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-dim" style={{ left: `${x(r.lo)}%`, width: `${Math.max(0.5, x(r.hi) - x(r.lo))}%` }} aria-hidden="true" />
      {r.lo < a && <span className="absolute left-0 top-1/2 -translate-y-1/2 text-[10px] leading-none text-ink-dim">◀</span>}
      {r.hi > b && <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[10px] leading-none text-ink-dim">▶</span>}
      {square !== undefined && (
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 bg-ink" style={{ left: `${x(r.est)}%`, width: square, height: square }} aria-hidden="true" />
      )}
    </>
  );

  return (
    <div className="space-y-1 text-[13px]" role="figure" aria-label={`Forest plot of ${measure}s`}>
      {rows.map((r) => {
        const size = Math.round(4 + 10 * Math.sqrt((r.weight ?? maxW * 0.3) / maxW));
        const on = picked === r.key;
        return (
          <button
            key={r.key}
            type="button"
            onClick={() => onPick?.(r.key)}
            className={`${grid} w-full items-center px-1 py-0.5 text-left ${on ? "bg-panel-3" : "hover:bg-panel-2"}`}
            aria-pressed={on}
          >
            <span className="col-span-2 min-w-0 sm:col-span-1">
              <span className="block truncate text-ink">{r.label}</span>
              {r.sub && <span className="block truncate text-[12px] text-ink-faint">{r.sub}</span>}
            </span>
            <span className={cell}>{bar(r, size)}</span>
            <span className="whitespace-nowrap text-right tabular-nums text-ink-dim">
              {ratioText(r.est)} <span className="text-ink-faint">({ratioText(r.lo)}–{ratioText(r.hi)})</span>
            </span>
          </button>
        );
      })}
      {summaries.map((sm, i) => (
        <div key={sm.label} className={`${grid} items-center px-1 pt-1 ${i === 0 ? "border-t-2 border-black" : ""}`}>
          <span className="col-span-2 min-w-0 sm:col-span-1">
            <span className="block text-ink">◆ {sm.label}</span>
            {sm.sub && <span className="block text-[12px] text-ink-faint">{sm.sub}</span>}
          </span>
          <span className={cell}>
            {bar({ ...sm, lo: sm.est, hi: sm.est })}
            {sm.pi && (
              <span className="absolute top-1/2 h-px -translate-y-1/2 bg-ink-dim" style={{ left: `${x(sm.pi[0])}%`, width: `${Math.max(0.5, x(sm.pi[1]) - x(sm.pi[0]))}%` }} aria-hidden="true" />
            )}
            <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
              <polygon points={`${x(sm.lo)},5 ${x(sm.est)},0 ${x(sm.hi)},5 ${x(sm.est)},10`} className="fill-[var(--color-locked)]" />
            </svg>
          </span>
          <span className="whitespace-nowrap text-right tabular-nums text-ink">
            {ratioText(sm.est)} <span className="text-ink-faint">({ratioText(sm.lo)}–{ratioText(sm.hi)})</span>
          </span>
        </div>
      ))}
      {/* The axis. */}
      <div className={`${grid} px-1`}>
        <span className="hidden sm:block" />
        <span className="relative col-start-1 h-8 sm:col-start-2">
          <span className="absolute inset-x-0 top-0 h-px bg-ink-faint" />
          {ticks.map((t) => (
            <span key={t} className="absolute top-0 -translate-x-1/2 text-center text-[11px] text-ink-faint" style={{ left: `${x(t)}%` }}>
              <span className="mx-auto block h-1.5 w-px bg-ink-faint" />
              {t}
            </span>
          ))}
        </span>
        <span className="text-right text-[11px] text-ink-faint">{measure} (95% CI)</span>
      </div>
      <div className={`${grid} px-1 text-[11px] text-ink-faint`}>
        <span className="hidden sm:block" />
        <span className="col-start-1 flex justify-between gap-2 sm:col-start-2">
          <span>← {left}</span>
          <span className="text-right">{right} →</span>
        </span>
      </div>
    </div>
  );
}

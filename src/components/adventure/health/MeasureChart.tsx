"use client";

import { valueText, type MeasureRow } from "@/lib/health/trials";

/** About `n` round ticks covering [lo, hi]. */
export function niceTicks(lo: number, hi: number, n = 5): number[] {
  const span = hi - lo || Math.abs(hi) || 1;
  const raw = span / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + step * 1e-9; t += step) out.push(Math.abs(t) < step * 1e-9 ? 0 : Number(t.toPrecision(12)));
  return out;
}

/** A tick's label: as few figures as it needs ("−2", "0.5", "−7.5"). */
const tickText = (t: number) => String(Number(t.toPrecision(3))).replace("-", "−");

/** The axis's ends: every value (and 0, for changes), with a little room. */
function domain(values: number[], withZero: boolean): [number, number] {
  const xs = withZero ? [...values, 0] : values;
  let lo = Math.min(...xs);
  let hi = Math.max(...xs);
  if (lo === hi) [lo, hi] = [lo - 1, hi + 1];
  const pad = (hi - lo) * 0.06;
  return [lo - pad, hi + pad];
}

const GOOD = "#40a060";
const BAD = "#d05050";

/** Which way the treatment moved against the comparison, coloured if we know which way is better. */
function moveColour(diff: number, better?: "lower" | "higher"): string {
  if (!better || diff === 0) return "var(--color-ink-dim, #666)";
  return (diff < 0) === (better === "lower") ? GOOD : BAD;
}

function Dot({ x, filled, title }: { x: number; filled: boolean; title: string }) {
  return (
    <span
      title={title}
      className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${filled ? "border-ink bg-ink" : "border-ink-dim bg-panel"}`}
      style={{ left: `${x}%` }}
    />
  );
}

const grid = "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,42%)_auto]";

/** A difference and its interval: "−0.48 (−0.57 to −0.40)". */
const diffText = (r: { diff: number; lo?: number; hi?: number }) => `${r.diff > 0 ? "+" : ""}${valueText(r.diff)}${r.lo !== undefined && r.hi !== undefined ? ` (${valueText(r.lo)} to ${valueText(r.hi)})` : ""}`;

/** A row's difference as shown: the trial's own exactly as posted (⇄ where it was posted as comparison minus treatment; its
 * level where not 95%), or worked out here from the groups' values and standard errors (*). */
const shownDiff = (r: MeasureRow) =>
  r.posted
    ? `${diffText({ diff: r.posted.d, lo: r.posted.lo, hi: r.posted.hi })}${r.posted.reversed ? " ⇄" : ""}${r.posted.level !== 95 ? ` ${r.posted.level}%` : ""}`
    : `${diffText(r)}${r.from === "none" ? "" : "*"}`;

export interface PooledMeasure {
  label: string;
  est: number;
  lo: number;
  hi: number;
  k: number;
  i2: number;
  pi?: [number, number];
  method: "hksj" | "wald";
}

/**
 * Measured results, a row a trial: where the comparison group ended up (○) and where the treatment group did (●), on the
 * measure's own scale (a change from the start, with 0 marked, or the value at the end), the gap between them coloured by
 * whether it went the better way; the difference and its 95% interval on the right. With `own`, each row has its own scale
 * (outcomes measured in different units). Under them, the pooled difference on a scale where 0 is no difference.
 */
export function MeasureChart({
  rows,
  unit,
  change,
  better,
  compared,
  pooled,
  own,
  picked,
  onPick,
}: {
  rows: readonly MeasureRow[];
  unit: string;
  change: boolean;
  better?: "lower" | "higher";
  /** What the comparison group had ("placebo", "the other treatment"). */
  compared: string;
  /** Pooled differences, one a kind of comparison (against placebo; against no treatment or usual care). */
  pooled?: readonly PooledMeasure[];
  own?: boolean;
  picked?: string | null;
  onPick?: (key: string) => void;
}) {
  const [lo, hi] = domain(
    rows.flatMap((r) => [r.treated, r.compared]),
    change,
  );
  const at = (v: number, d: [number, number] = [lo, hi]) => Math.min(100, Math.max(0, (100 * (v - d[0])) / (d[1] - d[0])));
  const ticks = niceTicks(lo, hi);

  return (
    <div className="space-y-1 text-[13px]" role="figure" aria-label={`Measured results in ${unit}`}>
      {rows.map((r) => {
        const d: [number, number] = own ? domain([r.treated, r.compared], r.effect.ch === 1) : [lo, hi];
        const [a, b] = [at(r.treated, d), at(r.compared, d)];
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
              <span className="block truncate text-ink">
                {own ? r.effect.o : `${r.trial.ac ?? r.trial.id}${r.trial.y ? ` · ${r.trial.y}` : ""}`}
                {r.effect.ni ? " · non-inferiority" : ""}
              </span>
              <span className="block truncate text-[12px] text-ink-faint">
                {own ? `${r.trial.ac ?? r.trial.id}${r.trial.y ? ` · ${r.trial.y}` : ""} · ` : ""}● {valueText(r.treated)} vs ○ {valueText(r.compared)}
                {own ? ` ${r.effect.u ?? ""}` : ""}
                {r.effect.fx && !own ? ` ${r.effect.u}` : ""} · {r.people[0].toLocaleString()} vs {r.people[1].toLocaleString()} people{r.effect.pt === "median" ? " · medians" : ""}
                {r.effect.cmp === "none" ? " · vs no treatment" : ""}
              </span>
            </span>
            <span className="relative h-5" aria-hidden="true">
              {(own ? r.effect.ch === 1 : change) && <span className="absolute inset-y-0 w-px bg-line" style={{ left: `${at(0, d)}%` }} />}
              <span className="absolute top-1/2 h-1 -translate-y-1/2" style={{ left: `${Math.min(a, b)}%`, width: `${Math.abs(a - b)}%`, background: moveColour(r.diff, own ? undefined : better) }} />
              <Dot x={b} filled={false} title={`${compared}: ${valueText(r.compared)}`} />
              <Dot x={a} filled title={`Treatment: ${valueText(r.treated)}`} />
            </span>
            <span className="whitespace-nowrap text-right tabular-nums text-ink-dim">
              {shownDiff(r)}
            </span>
          </button>
        );
      })}
      {!own && (
        <div className={`${grid} px-1`}>
          <span className="hidden sm:block" />
          <span className="relative col-start-1 h-8 sm:col-start-2">
            <span className="absolute inset-x-0 top-0 h-px bg-ink-faint" />
            {ticks.map((t) => (
              <span key={t} className="absolute top-0 -translate-x-1/2 text-center text-[11px] text-ink-faint" style={{ left: `${at(t)}%` }}>
                <span className="mx-auto block h-1.5 w-px bg-ink-faint" />
                {tickText(t)}
              </span>
            ))}
          </span>
          <span className="text-right text-[11px] text-ink-faint">{change ? `Change, ${unit}` : unit}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-x-3 px-1 text-[11px] text-ink-faint">
        <span>● treatment</span>
        <span>○ {compared}</span>
        {!own && better && (
          <span>
            <span style={{ color: GOOD }}>━</span> the better way · <span style={{ color: BAD }}>━</span> the worse way ({better} is better)
          </span>
        )}
        <span>right: the difference, treatment minus {compared} (95% CI)</span>
      </div>
      <p className="px-1 text-[11px] text-ink-faint">
        Exactly as the trials posted them: each group&apos;s value (● ○), and differences with no * (the trial&apos;s own analysis, with its interval; ⇄ marks one posted as comparison minus treatment, and 90% or 99%
        an interval at that level). * Worked out here: the difference of the two groups&apos; values and its interval from their standard errors (worked out from the posted SD, SE or interval), or several doses combined.
      </p>
      {pooled?.map((p, i) => <PooledDifference key={p.label} pooled={p} unit={unit} better={better} first={i === 0} />)}
    </div>
  );
}

/** The pooled difference as a diamond on a scale centred on 0 (no difference), with its prediction interval as a thin line. */
function PooledDifference({ pooled, unit, better, first }: { pooled: PooledMeasure; unit: string; better?: "lower" | "higher"; first: boolean }) {
  const m = Math.max(Math.abs(pooled.lo), Math.abs(pooled.hi), ...(pooled.pi ? pooled.pi.map(Math.abs) : [])) * 1.15 || 1;
  const at = (v: number) => (100 * (v + m)) / (2 * m);
  const ticks = niceTicks(-m, m, 4);
  return (
    <div className={`space-y-0.5 px-1 pt-1 ${first ? "border-t-2 border-black" : ""}`}>
      <div className={`${grid} items-center`}>
        <span className="col-span-2 min-w-0 sm:col-span-1">
          <span className="block text-ink">◆ {pooled.label}</span>
          <span className="block text-[12px] text-ink-faint">
            {pooled.k} randomised trials, random effects (REML{pooled.method === "hksj" ? ", Hartung–Knapp interval" : ""}) · I² {Math.round(pooled.i2)}%
            {pooled.pi ? ` · a new trial: ${valueText(pooled.pi[0])} to ${valueText(pooled.pi[1])}` : ""}
          </span>
        </span>
        <span className="relative h-5" aria-hidden="true">
          <span className="absolute inset-y-0 w-px bg-ink" style={{ left: "50%" }} />
          {pooled.pi && <span className="absolute top-1/2 h-px -translate-y-1/2 bg-ink-dim" style={{ left: `${at(pooled.pi[0])}%`, width: `${at(pooled.pi[1]) - at(pooled.pi[0])}%` }} />}
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 10" preserveAspectRatio="none">
            <polygon points={`${at(pooled.lo)},5 ${at(pooled.est)},0 ${at(pooled.hi)},5 ${at(pooled.est)},10`} style={{ fill: pooled.lo > 0 || pooled.hi < 0 ? moveColour(pooled.est, better) : "var(--color-ink-dim)" }} />
          </svg>
        </span>
        <span className="whitespace-nowrap text-right tabular-nums text-ink">{diffText({ diff: pooled.est, lo: pooled.lo, hi: pooled.hi })}</span>
      </div>
      <div className={grid}>
        <span className="hidden sm:block" />
        <span className="relative col-start-1 h-8 sm:col-start-2">
          <span className="absolute inset-x-0 top-0 h-px bg-ink-faint" />
          {ticks.map((t) => (
            <span key={t} className="absolute top-0 -translate-x-1/2 text-center text-[11px] text-ink-faint" style={{ left: `${at(t)}%` }}>
              <span className="mx-auto block h-1.5 w-px bg-ink-faint" />
              {tickText(t)}
            </span>
          ))}
        </span>
        <span className="text-right text-[11px] text-ink-faint">Difference, {unit}</span>
      </div>
      {first && (
        <p className="text-[11px] text-ink-faint">
          Worked out here. For a difference, no difference is 0 (for a ratio it&apos;s 1). A diamond clear of 0 (coloured) means the trials together show a difference; one across 0 (grey), that they can&apos;t tell. The
          thin line: where a new trial&apos;s true difference would probably fall, given how much they differ. Exploratory: only trials that posted results on ClinicalTrials.gov, with no check of each one&apos;s risk of bias.
        </p>
      )}
    </div>
  );
}

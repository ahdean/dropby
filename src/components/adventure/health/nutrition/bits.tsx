"use client";

import { useEffect, useState } from "react";
import {
  DESIGNS,
  OUTCOMES,
  PRONE,
  certaintyDots,
  intervalName,
  isHighLow,
  isVersus,
  lower,
  num,
  pubmed,
  resultText,
  rowKey,
  rowName,
  side,
  type Evidence,
  type Row,
} from "@/lib/health/nutrition";

/** Downloads something once shown: undefined while it's on its way, null if it couldn't be fetched. */
export function useData<T>(load: () => Promise<T | null>): T | null | undefined {
  const [data, setData] = useState<T | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void load().then((d) => {
      if (live) setData(d);
    });
    return () => {
      live = false;
    };
    // The loader is fixed for the life of the component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return data;
}

export function Waiting({ data }: { data: unknown }) {
  return <p className="text-[14px] text-ink-faint">{data === null ? "The evidence couldn't be fetched. Check your connection, then open this again." : "Fetching the evidence…"}</p>;
}

/** Blue: the whole interval is on the lower-risk side. Red: higher. Grey: it includes no difference. */
export const SIDE_COLOUR = { lower: "var(--color-free)", higher: "var(--color-danger)", unclear: "var(--color-ink-faint)" } as const;
export const tint = (s: keyof typeof SIDE_COLOUR) => (s === "unclear" ? "var(--color-panel-2)" : `color-mix(in srgb, ${SIDE_COLOUR[s]} 24%, var(--color-panel))`);

/** Where a ratio falls between `a` and `b` on a log scale, 0 to 100. */
export const pos = (v: number, a: number, b: number) => Math.min(100, Math.max(0, (100 * Math.log(v / a)) / Math.log(b / a)));

export const link = "underline decoration-dotted";

export function Source({ row }: { row: { author: string; year: string; journal: string; pmid: string } }) {
  return (
    <a href={pubmed(row.pmid)} target="_blank" rel="noopener noreferrer" className={`text-ink-dim ${link}`}>
      {row.author} {row.year}, {row.journal}
    </a>
  );
}

/** A cited paper: "Subar 2003". */
export function Cite({ id, children }: { id: number; children: React.ReactNode }) {
  return (
    <a href={pubmed(id)} target="_blank" rel="noopener noreferrer" className={`whitespace-nowrap text-ink-faint ${link}`}>
      {children}
    </a>
  );
}

/** Four dots for a certainty rating. */
export function Dots({ cert }: { cert?: string }) {
  const n = certaintyDots(cert);
  if (!n) return null;
  return (
    <span className="inline-flex gap-px align-middle" title={`Certainty, as the authors rate it: ${cert}`} aria-label={`certainty ${cert}`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 border border-ink-dim ${i <= n ? "bg-ink-dim" : ""}`} />
      ))}
    </span>
  );
}

export const certaintyText = (r: Row) => (r.cert ? `${r.cert}${r.certby ? ` (${r.certby})` : ""}` : "not given in what we read");

/** A triangle centred on (x, y), its point up or down: how trials are drawn, so they never look like a cohort's circle. */
export const triangle = (x: number, y: number, r: number, down = false) => {
  const s = down ? -1 : 1;
  return `M${x} ${y - r * s}L${x + r} ${y + 0.8 * r * s}L${x - r} ${y + 0.8 * r * s}Z`;
};

/** The marks by kind of study, for a legend. */
export function MarkKey({ designs }: { designs: readonly Row["design"][] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 px-1 text-[13px] text-ink-dim">
      {designs.includes("cohorts") && <span>● cohorts</span>}
      {designs.some((d) => d === "trial" || d === "trials") && <span>▲ trials</span>}
      {designs.includes("genetic") && <span>◆ genes</span>}
    </p>
  );
}

/** An interval as a bar, its estimate as a mark (circle: cohorts, triangle: trials, diamond: genes), and the line of no difference. */
export function Interval({ lo, hi, est, a = 0.5, b = 2, design = "cohorts", pi, coloured = true }: { lo: number; hi: number; est: number; a?: number; b?: number; design?: Row["design"]; pi?: [number, number]; coloured?: boolean }) {
  const s = coloured ? side({ lo: String(lo), hi: String(hi) }) : "unclear";
  const colour = s === "unclear" ? "var(--color-ink-dim)" : SIDE_COLOUR[s];
  return (
    <span className="relative block h-5 w-full" aria-hidden="true">
      <span className="absolute inset-y-0 w-px bg-ink-faint" style={{ left: `${pos(1, a, b)}%` }} />
      {pi && <span className="absolute top-1/2 h-px -translate-y-1/2 border-t border-dashed border-ink-faint" style={{ left: `${pos(pi[0], a, b)}%`, width: `${pos(pi[1], a, b) - pos(pi[0], a, b)}%` }} />}
      <span className="absolute top-1/2 h-0.5 -translate-y-1/2" style={{ left: `${pos(lo, a, b)}%`, width: `${Math.max(1, pos(hi, a, b) - pos(lo, a, b))}%`, background: colour }} />
      {lo < a && <span className="absolute left-0 top-1/2 -translate-y-1/2 text-[10px] leading-none text-ink-dim">◀</span>}
      {hi > b && <span className="absolute right-0 top-1/2 -translate-y-1/2 text-[10px] leading-none text-ink-dim">▶</span>}
      {design === "trial" || design === "trials" ? (
        <svg viewBox="0 0 16 16" className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2" style={{ left: `${pos(est, a, b)}%` }}>
          <path d={triangle(8, 8, 6)} fill={colour} stroke="var(--color-panel)" strokeWidth={2} paintOrder="stroke" />
        </svg>
      ) : (
        <span className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 ring-2 ring-[var(--color-panel)] ${design === "cohorts" ? "rounded-full" : "rotate-45"}`} style={{ left: `${pos(est, a, b)}%`, background: colour }} />
      )}
    </span>
  );
}

/** A row of a forest plot: its label (on a line of its own on a phone), the plot, and the number, the same width in every row so the plots line up. */
export const FOREST = "grid grid-cols-[minmax(0,1fr)_7.5rem] gap-x-3 sm:grid-cols-[minmax(0,1fr)_minmax(9rem,38%)_7.5rem]";

export function Axis({ a = 0.5, b = 2, ticks = [0.5, 0.7, 1, 1.4, 2], left = "lower risk", right = "higher risk" }: { a?: number; b?: number; ticks?: number[]; left?: string; right?: string }) {
  return (
    <div className={`${FOREST} px-1 text-[11px] text-ink-faint`} aria-hidden="true">
      <span className="hidden sm:block" />
      <span className="relative block h-9">
        <span className="absolute inset-x-0 top-0 h-px bg-ink-faint" />
        {ticks.map((t) => (
          <span key={t} className="absolute top-0 -translate-x-1/2" style={{ left: `${pos(t, a, b)}%` }}>
            <span className="mx-auto block h-1.5 w-px bg-ink-faint" />
            {t}
          </span>
        ))}
        <span className="absolute inset-x-0 bottom-0 flex justify-between">
          <span>← {left}</span>
          <span>{right} →</span>
        </span>
      </span>
      <span />
    </div>
  );
}

function Part({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-3 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
      <dt className="text-ink-faint">{name}</dt>
      <dd className="min-w-0 text-ink-dim">{children}</dd>
    </div>
  );
}

/** Everything about one result: the paper's words, who was studied, how, and what could bias it. */
export function StudyCard({ row, ev }: { row: Row; ev: Evidence }) {
  const s = ev.studies[row.pmid];
  return (
    <div className="space-y-2 border-2 border-black bg-panel p-2 text-[14px]">
      <p className="text-[15px] text-ink">
        {resultText(row)}
        <span className="text-ink-dim">, {row.per}</span>
      </p>
      <p className="text-ink-dim">
        &ldquo;…{row.quote}…&rdquo; <Source row={row} />
      </p>
      {row.note && <p className="text-ink-dim">{row.note}</p>}
      <dl className="space-y-1">
        {s && (
          <>
            <Part name="Type of study">{s.type}</Part>
            <Part name="Who">{s.pop}</Part>
            <Part name="Size">{s.size}</Part>
            {s.diet && <Part name="Diet measured by">{s.diet}</Part>}
            <Part name="How">{s.how}</Part>
          </>
        )}
        <Part name="Certainty">
          {certaintyText(row)}
          {row.i2 && `. Differences between its studies: I² ${row.i2}`}
        </Part>
        {s?.said && s.said.length > 0 && <Part name="Limits they give">{s.said.join(" ")}</Part>}
        {s && (
          <Part name="Watch for (our judgement)">
            <ul className="space-y-0.5">
              {s.prone.map((p) => (
                <li key={p}>
                  <span className="text-ink">{PRONE[p][0]}.</span> {PRONE[p][1]}
                </li>
              ))}
            </ul>
          </Part>
        )}
        {s?.fund && <Part name="Paid for by">{s.fund}</Part>}
        <Part name="What we read">{s?.full ? "The full paper." : "The abstract only: the full paper wasn't free to read, so its own limits may be missing here."}</Part>
      </dl>
    </div>
  );
}

/** Results as a forest plot whose rows open into study cards. */
export function EvidenceRows({
  rows,
  ev,
  label = (r) => OUTCOMES[r.out],
  named = false,
  a = 0.5,
  b = 2,
}: {
  rows: readonly Row[];
  ev: Evidence;
  label?: (r: Row) => string;
  /** The label already names the paper. */
  named?: boolean;
  a?: number;
  b?: number;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="space-y-0.5">
      {rows.map((r) => {
        const key = rowKey(r);
        const on = open === key;
        return (
          <div key={key}>
            <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : key)} className={`${FOREST} w-full items-center px-1 py-1 text-left text-[14px] ${on ? "bg-panel-3" : "hover:bg-panel-2"}`}>
              <span className="col-span-2 min-w-0 sm:col-span-1">
                <span className="block text-ink">
                  {DESIGNS[r.design].icon} {label(r)}
                </span>
                <span className="block text-[12px] text-ink-faint">
                  {[r.per, [r.name, !named && `${r.author} ${r.year}`].filter(Boolean).join(", ")].filter(Boolean).join(" · ")} <Dots cert={r.cert} />
                </span>
              </span>
              {r.m === "MD" ? <span className="text-[12px] text-ink-faint sm:text-right">difference in means</span> : <Interval lo={num(r.lo)} hi={num(r.hi)} est={num(r.v)} a={a} b={b} design={r.design} />}
              <span className="text-right tabular-nums text-ink-dim">
                <span className="text-ink">
                  {r.v}
                  {r.m === "MD" ? ` ${r.unit}` : ""}
                </span>
                <span className="block text-[12px]">
                  {r.lo} to {r.hi}
                  {intervalName(r) !== "95% CI" && ` (${intervalName(r)})`}
                </span>
              </span>
            </button>
            {on && <StudyCard row={r} ev={ev} />}
          </div>
        );
      })}
    </div>
  );
}

export interface TableRow {
  key: string;
  label: string;
  /** Opens the food's own page. */
  food?: string;
}

/** Foods (or diets, or swaps) down, diseases across: each cell a relative risk with its interval, opening under its row. */
export function EvidenceTable({
  ev,
  groups,
  cols,
  get,
  first,
  onFood,
  corner = "",
}: {
  ev: Evidence;
  groups: { name?: string; rows: TableRow[] }[];
  cols: { key: string; label: string }[];
  get: (row: string, col: string) => Row | undefined;
  /** The cell open at the start: [row, column]. */
  first?: [string, string];
  onFood?: (id: string) => void;
  corner?: string;
}) {
  const [open, setOpen] = useState<string | null>(first ? first.join("|") : null);
  return (
    <div className="@container overflow-x-auto border-2 border-black" tabIndex={0} role="region" aria-label="Evidence table (scrolls sideways)">
      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="bg-panel-2 text-left align-bottom">
            <th className="sticky left-0 z-10 bg-panel-2 p-1 font-normal text-ink-faint">{corner}</th>
            {cols.map((c) => (
              <th key={c.key} scope="col" className="min-w-[4.6rem] p-1 font-normal leading-tight text-ink">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((g, gi) => (
          <tbody key={g.name ?? gi}>
            {g.name && (
              <tr>
                <th colSpan={cols.length + 1} scope="colgroup" className="bg-panel p-0 text-left font-normal text-ink-faint">
                  <span className="sticky left-0 inline-block px-1 pt-2">{g.name}</span>
                </th>
              </tr>
            )}
            {g.rows.map((row) => {
              const at = cols.find((c) => open === `${row.key}|${c.key}`);
              const chosen = at && get(row.key, at.key);
              return (
                <FragmentRow key={row.key}>
                  <tr>
                    <th scope="row" className="sticky left-0 z-10 max-w-[7.5rem] bg-panel p-1 text-left font-normal leading-tight text-ink sm:max-w-none">
                      {row.food && onFood ? (
                        <button type="button" onClick={() => onFood(row.food!)} className={`text-left ${link}`}>
                          {row.label}
                        </button>
                      ) : (
                        row.label
                      )}
                    </th>
                    {cols.map((c) => {
                      const r = get(row.key, c.key);
                      if (!r)
                        return (
                          <td key={c.key} className="p-px text-center text-[13px] text-ink-faint" aria-label="no number found">
                            –
                          </td>
                        );
                      const id = `${row.key}|${c.key}`;
                      return (
                        <td key={c.key} className="p-px">
                          <button
                            type="button"
                            aria-expanded={open === id}
                            onClick={() => setOpen(open === id ? null : id)}
                            aria-label={`${rowName(r)}, ${OUTCOMES[r.out]}: ${resultText(r)}, ${r.per}`}
                            title={`${resultText(r)}, ${r.per}`}
                            className={`block w-full px-1 pb-0.5 pt-1 text-left tabular-nums ${open === id ? "outline outline-2 -outline-offset-2 outline-[var(--color-ink)]" : "hover:brightness-110"}`}
                            style={{ background: tint(side(r)) }}
                          >
                            <span className="flex items-baseline justify-between gap-1">
                              <span className="text-[15px] text-ink">{r.v}</span>
                              <span className="flex items-center gap-1 text-[10px] text-ink-dim">
                                {isHighLow(r) && <span title="Highest against lowest intake">H/L</span>}
                                {isVersus(r) && <span title="One amount against none or little">vs 0</span>}
                                <Dots cert={r.cert} />
                              </span>
                            </span>
                            <span className="relative mt-0.5 block h-1.5" aria-hidden="true">
                              <span className="absolute inset-y-0 w-px bg-ink-faint" style={{ left: "50%" }} />
                              <span className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink-dim" style={{ left: `${pos(num(r.lo), 0.5, 2)}%`, width: `${Math.max(2, pos(num(r.hi), 0.5, 2) - pos(num(r.lo), 0.5, 2))}%` }} />
                              <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${pos(num(r.v), 0.5, 2)}%` }} />
                            </span>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                  {chosen && (
                    <tr>
                      <td colSpan={cols.length + 1} className="p-0">
                        <div className="sticky left-0 w-[100cqw] space-y-1 bg-panel-2 p-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h4 className="text-[16px] text-ink">
                              {rowName(chosen)} and {lower(OUTCOMES[chosen.out])}
                            </h4>
                            {row.food && onFood && (
                              <button type="button" onClick={() => onFood(row.food!)} className="btn btn-sm tile tile-dark">
                                All the evidence on {lower(row.label)}
                              </button>
                            )}
                          </div>
                          <StudyCard row={chosen} ev={ev} />
                        </div>
                      </td>
                    </tr>
                  )}
                </FragmentRow>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}
function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function TableKey() {
  const chip = "mr-1 inline-block h-3 w-3 border border-black align-[-1px]";
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink-dim">
      <span>
        <span className={chip} style={{ background: tint("lower") }} />
        lower risk, whole interval below 1
      </span>
      <span>
        <span className={chip} style={{ background: tint("higher") }} />
        higher risk, whole interval above 1
      </span>
      <span>
        <span className={chip} style={{ background: tint("unclear") }} />
        interval includes or touches 1
      </span>
      <span>H/L: highest against lowest intake. vs 0: one amount against none or little. The rest are per amount</span>
      <span>
        <Dots cert="high" /> the authors&apos; own certainty rating: four is high, one very low
      </span>
    </p>
  );
}

/** A row of buttons, one on at a time. */
export function Choice<T extends string>({ options, value, onChange, label }: { options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {options.map(([k, name]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)} className={`btn btn-sm tile ${value === k ? "tile-locked" : "tile-dark"}`}>
          {name}
        </button>
      ))}
    </div>
  );
}

/** A share of people, as a bar with its number. */
export function ShareBar({ label, value, max, text, colour = "var(--color-ink-dim)" }: { label: string; value: number; max: number; text: string; colour?: string }) {
  return (
    <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] items-center gap-2 text-[13px] sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
      <span className="text-ink-dim">{label}</span>
      <span className="flex items-center gap-2">
        <span className="h-3" style={{ width: `${(78 * value) / max}%`, background: colour }} aria-hidden="true" />
        <span className="whitespace-nowrap tabular-nums text-ink">{text}</span>
      </span>
    </div>
  );
}

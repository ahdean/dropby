"use client";

import { useEffect, useMemo, useState } from "react";
import { causeName, loadBurden, usBurden, type Burden, type Who } from "@/lib/health/burden";

const SHOWN = 15;
const YLL = "#ff7272";
const YLD = "#ffc93a";

/** "1,234". */
const num = (x: number) => Math.round(x).toLocaleString("en-US");

/**
 * The burden of disease in the United States (WHO's Global Health Estimates, 2019): healthy years of life lost (DALYs) a
 * year per 100,000 people, by cause, split into years lost to dying early (YLL) and years lived with illness or disability
 * (YLD); for everyone, women or men, at all ages or one age group.
 */
export function BurdenChart() {
  const [burden, setBurden] = useState<Burden | null>(null);
  const [who, setWho] = useState<Who>("all");
  const [age, setAge] = useState<number | "all">("all");
  const [all, setAll] = useState(false);
  useEffect(() => {
    let live = true;
    void loadBurden().then((b) => {
      if (live) setBurden(b);
    });
    return () => {
      live = false;
    };
  }, []);
  const rows = useMemo(() => (burden ? usBurden(burden, who, age) : []), [burden, who, age]);
  const total = rows.reduce((s, r) => s + r.daly, 0);
  const yllShare = total ? rows.reduce((s, r) => s + r.yll, 0) / total : 0;
  const shown = all ? rows : rows.slice(0, SHOWN);
  const top = shown[0]?.daly ?? 1;

  return (
    <div className="space-y-2">
      <div>
        <h3 className="text-[17px] text-ink">📉 Burden of disease in the United States</h3>
        <p className="text-[14px] text-ink-dim">
          Healthy years of life lost to each cause (DALYs): years lost to dying early, plus years lived with illness or disability, weighted by how much health they take. A year a person each, per 100,000 people.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Who">
          {(
            [
              ["all", "Everyone"],
              ["F", "Women"],
              ["M", "Men"],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={who === id} className={`btn btn-sm tile ${who === id ? "tile-locked" : "tile-dark"}`} onClick={() => setWho(id)}>
              {label}
            </button>
          ))}
        </div>
        <select
          className="min-w-0 border-2 border-black bg-panel px-1 py-1 text-[15px]"
          value={age}
          onChange={(e) => setAge(e.target.value === "all" ? "all" : Number(e.target.value))}
          aria-label="Ages"
        >
          <option value="all">All ages</option>
          {burden?.ages.map(([lo, hi], i) => (
            <option key={lo} value={i}>
              {hi >= 100 ? `${lo} and over` : `${lo}–${hi - 1}`}
            </option>
          ))}
        </select>
      </div>
      {!burden ? (
        <p className="text-[15px] text-ink-faint">Loading the burden of disease…</p>
      ) : (
        <>
          <p className="text-[14px] text-ink-dim">
            {num(total)} healthy years lost a year per 100,000 {who === "F" ? "women" : who === "M" ? "men" : "people"}
            {age === "all" ? "" : ` aged ${burden.ages[age][1] >= 100 ? `${burden.ages[age][0]} and over` : `${burden.ages[age][0]}–${burden.ages[age][1] - 1}`}`}: {Math.round(100 * yllShare)}% from dying early,{" "}
            {Math.round(100 * (1 - yllShare))}% from living with illness.
          </p>
          <div className="space-y-1" role="figure" aria-label="Healthy years lost by cause">
            {shown.map((r, i) => (
              <div key={r.cause.code} className="grid grid-cols-[1.5rem_minmax(0,9rem)_minmax(0,1fr)_3.5rem] items-center gap-x-2 text-[13px] sm:grid-cols-[1.5rem_minmax(0,14rem)_minmax(0,1fr)_4rem]">
                <span className="text-right text-ink-faint">{i + 1}</span>
                <span className="truncate text-ink" title={r.cause.name}>
                  {causeName(r.cause)}
                </span>
                <span className="flex h-3" aria-hidden="true">
                  <span style={{ width: `${(100 * r.yll) / top}%`, background: YLL }} />
                  <span style={{ width: `${(100 * r.yld) / top}%`, background: YLD }} />
                </span>
                <span className="text-right tabular-nums text-ink-dim">{num(r.daly)}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 text-[12px] text-ink-faint">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5" style={{ background: YLL }} /> dying early (YLL)
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2.5 w-2.5" style={{ background: YLD }} /> living with illness (YLD)
            </span>
            {rows.length > SHOWN && (
              <button type="button" className="underline decoration-dotted" onClick={() => setAll(!all)}>
                {all ? `Show the top ${SHOWN}` : `Show all ${rows.length} causes`}
              </button>
            )}
          </div>
          <details className="text-[14px] text-ink-dim">
            <summary className="cursor-pointer text-ink">How DALYs are counted</summary>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <b>Years of life lost (YLL)</b>: each death counts the years someone that age could still expect to live, by a standard of the longest lives anywhere. A death at 30 counts far more than one at 85.
              </li>
              <li>
                <b>Years lived with disability (YLD)</b>: each year with a condition counts its disability weight, from 0 (full health) to 1 (as bad as death): mild hearing loss about 0.01, back pain 0.02–0.3, severe depression
                0.3–0.6.
              </li>
              <li>
                <b>DALYs</b> = YLL + YLD: one DALY is one year of healthy life lost. They let deaths and illnesses be weighed on one scale, which is why back pain, falls and hearing loss rank high though they rarely kill.
              </li>
              <li>
                From {burden.source}, which WHO builds mostly from the Global Burden of Disease study; for non-commercial use, with credit to WHO. 2019 is the last year before COVID-19 (and matches the hero&apos;s death rates).
              </li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

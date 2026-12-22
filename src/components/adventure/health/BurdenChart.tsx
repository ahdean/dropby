"use client";

import { useEffect, useMemo, useState } from "react";
import { SheetLinks } from "./SheetLinks";
import { GBD_US_2021, SHOW_STATE_ESTIMATES, burdenByFactor, causeName, loadBurden, loadStates, stateExposure, stateTotals, usBurden, type Burden, type StateData, type Who } from "@/lib/health/burden";

const SHOWN = 15;
const YLL = "#ff7272";
const YLD = "#ffc93a";

/** "1,234". */
const num = (x: number) => Math.round(x).toLocaleString("en-US");

const times = (x: number) => `×${x.toFixed(2)}`;
/** The country's healthy years lost a year per 100,000 (for everyone or one sex, all ages or one age group). */
const usTotalFor = (b: Burden, who: Who, age: number | "all") => usBurden(b, who, age).reduce((s, r) => s + r.daly, 0);

/**
 * The burden of disease in the United States (WHO's Global Health Estimates, 2019): healthy years of life lost (DALYs) a
 * year per 100,000 people, by cause, split into years lost to dying early (YLL) and years lived with illness or disability
 * (YLD); for everyone, women or men, at all ages or one age group; and in each state (its deaths by cause and long-term
 * conditions against the country's), with every state ranked; and what causes it, by risk factor, with each state's own
 * risk factors (BRFSS), and the states ranked by any one of them.
 */
export function BurdenChart() {
  const [burden, setBurden] = useState<Burden | null>(null);
  const [who, setWho] = useState<Who>("all");
  const [age, setAge] = useState<number | "all">("all");
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [states, setStates] = useState<StateData | null>(null);
  const [place, setPlace] = useState("");
  const [picked, setPicked] = useState<number | null>(null);
  /** The states compared by all causes (""), or by one risk factor's burden. */
  const [rankBy, setRankBy] = useState("");
  useEffect(() => {
    let live = true;
    void loadBurden().then((b) => {
      if (live) setBurden(b);
    });
    if (SHOW_STATE_ESTIMATES)
      void loadStates().then((d) => {
        if (live) setStates(d);
      });
    return () => {
      live = false;
    };
  }, []);
  const where = useMemo(() => (place && states ? { data: states, state: place } : undefined), [place, states]);
  const rows = useMemo(() => (burden ? usBurden(burden, who, age, where) : []), [burden, who, age, where]);
  const usTotal = useMemo(() => (burden ? usTotalFor(burden, who, age) : 0), [burden, who, age]);
  const ranking = useMemo(() => (burden && states ? stateTotals(burden, states, who, age) : []), [burden, states, who, age]);
  const usFactors = useMemo(() => (burden ? burdenByFactor(burden, who) : []), [burden, who]);
  const factors = useMemo(() => (burden && where ? burdenByFactor(burden, who, where) : usFactors), [burden, who, where, usFactors]);
  const usFactor = (factor: string) => usFactors.find((f) => f.factor === factor);
  const topFactor = Math.max(factors[0]?.daly ?? 1, ...factors.map((f) => usFactor(f.factor)?.daly ?? 0));
  const factorRanking = useMemo(
    () =>
      burden && states && rankBy
        ? states.states
            .map((state) => {
              const f = burdenByFactor(burden, who, { data: states, state }, rankBy)[0];
              return { state, daly: f?.daly ?? 0, share: f?.share ?? 0 };
            })
            .sort((x, y) => y.daly - x.daly)
        : [],
    [burden, states, who, rankBy],
  );
  const usRankFactor = usFactors.find((f) => f.factor === rankBy);
  const total = rows.reduce((s, r) => s + r.daly, 0);
  const yllShare = total ? rows.reduce((s, r) => s + r.yll, 0) / total : 0;
  const shown = all ? rows : rows.slice(0, SHOWN);
  const top = Math.max(shown[0]?.daly ?? 1, ...shown.map((r) => r.us ?? 0));
  const placeName = place || "the United States";

  return (
    <div className="space-y-2">
      <div>
        <h3 className="text-[17px] text-ink">📉 Burden of disease in {placeName}</h3>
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
        {SHOW_STATE_ESTIMATES && (
          <select className="w-full min-w-0 max-w-full border-2 border-black bg-panel px-1 py-1 text-[15px] sm:w-auto" value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Where">
            <option value="">The United States</option>
            {states?.states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        )}
      </div>
      {!burden ? (
        <p className="text-[15px] text-ink-faint">Loading the burden of disease…</p>
      ) : (
        <>
          <p className="text-[14px] text-ink-dim">
            {num(total)} healthy years lost a year per 100,000 {who === "F" ? "women" : who === "M" ? "men" : "people"}
            {age === "all" ? "" : ` aged ${burden.ages[age][1] >= 100 ? `${burden.ages[age][0]} and over` : `${burden.ages[age][0]}–${burden.ages[age][1] - 1}`}`}: {Math.round(100 * yllShare)}% from dying early,{" "}
            {Math.round(100 * (1 - yllShare))}% from living with illness.
            {where && usTotal > 0 && (
              <>
                {" "}
                <b>{times(total / usTotal)}</b> the country&apos;s ({num(usTotal)}), as if {place} had the country&apos;s ages.
              </>
            )}
          </p>
          <div className="space-y-1" role="figure" aria-label="Healthy years lost by cause">
            {shown.map((r, i) => (
              <div key={r.cause.code}>
                <button
                  type="button"
                  disabled={!where}
                  onClick={() => setPicked(picked === r.cause.code ? null : r.cause.code)}
                  aria-expanded={where ? picked === r.cause.code : undefined}
                  className={`grid w-full grid-cols-[1.5rem_minmax(0,9rem)_minmax(0,1fr)_3.5rem] items-center gap-x-2 text-left text-[13px] sm:grid-cols-[1.5rem_minmax(0,14rem)_minmax(0,1fr)_4rem] ${where ? (picked === r.cause.code ? "bg-panel-3" : "hover:bg-panel-2") : ""}`}
                >
                  <span className="text-right text-ink-faint">{i + 1}</span>
                  <span className="truncate text-ink" title={r.cause.name}>
                    {causeName(r.cause)}
                  </span>
                  <span className="relative flex h-3" aria-hidden="true">
                    <span style={{ width: `${(100 * r.yll) / top}%`, background: YLL }} />
                    <span style={{ width: `${(100 * r.yld) / top}%`, background: YLD }} />
                    {r.us !== undefined && <span className="absolute inset-y-[-2px] w-0.5 bg-ink" style={{ left: `${Math.min(99.5, (100 * r.us) / top)}%` }} />}
                  </span>
                  <span className="text-right tabular-nums text-ink-dim">{num(r.daly)}</span>
                </button>
                {where && picked === r.cause.code && (
                  <div className="ml-8 border-l-2 border-black pl-2 text-[12px] text-ink-dim">
                    <div>
                      The country&apos;s: {num(r.us ?? 0)} ({times(r.daly / Math.max(1e-9, r.us ?? 1))} here).
                    </div>
                    <div>
                      Dying early: {num(r.yll)} against {num(r.usYll ?? 0)},{" "}
                      {r.deathsFrom ? `from ${place}'s ${r.deathsFrom} against the country's` : "at the country's rate (no state figures for it)"}.
                    </div>
                    <div>
                      Living with it: {num(r.yld)} against {num(r.usYld ?? 0)},{" "}
                      {!r.illnessFrom
                        ? "at the country's rate (no state figures for it)"
                        : /stand-in/.test(r.illnessFrom)
                          ? `following ${place}'s ${r.illnessFrom.replace(", as a stand-in", "")} against the country's, as a stand-in`
                          : `from ${place}'s share of ${r.illnessFrom}, against the country's (by age)`}
                      .
                    </div>
                  </div>
                )}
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
            {where && (
              <span className="flex items-center gap-1">
                <span className="inline-block h-3 w-0.5 bg-ink" /> the country&apos;s · tap a cause for where {place}&apos;s comes from
              </span>
            )}
            {rows.length > SHOWN && (
              <button type="button" className="underline decoration-dotted" onClick={() => setAll(!all)}>
                {all ? `Show the top ${SHOWN}` : `Show all ${rows.length} causes`}
              </button>
            )}
          </div>
          {SHOW_STATE_ESTIMATES && ranking.length > 0 && (
            <details className="space-y-1 border-t-2 border-black pt-2">
              <summary className="cursor-pointer text-[15px] text-ink">🗺️ The states compared</summary>
              <label className="flex flex-wrap items-center gap-2 text-[13px] text-ink-dim">
                By
                <select value={rankBy} onChange={(e) => setRankBy(e.target.value)} className="border-2 border-black bg-panel px-1 py-0.5 text-ink" aria-label="Compare the states by">
                  <option value="">all causes</option>
                  {usFactors.map((f) => (
                    <option key={f.factor} value={f.factor}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-[13px] text-ink-dim">
                {rankBy
                  ? `The healthy years ${usRankFactor?.label.replace(/^\P{L}+/u, "").toLowerCase() ?? rankBy} takes a year per 100,000 ${who === "F" ? "women" : who === "M" ? "men" : "people"} (all ages) in each state, from the state's own risk factors and its own burden of each disease; and its share of all the state's healthy years lost. Tap one to see it.`
                  : `Healthy years lost a year per 100,000 ${who === "F" ? "women" : who === "M" ? "men" : "people"}${age === "all" ? "" : " at these ages"} in each state, as if each had the country's ages (so an older state isn't counted worse for being older). Tap one to see its causes.`}
              </p>
              {rankBy ? (
                <div className="space-y-0.5">
                  {factorRanking.map((t, i) => (
                    <button
                      key={t.state}
                      type="button"
                      onClick={() => {
                        setPlace(place === t.state ? "" : t.state);
                        setOpen(rankBy);
                      }}
                      aria-pressed={place === t.state}
                      className={`grid w-full grid-cols-[1.5rem_minmax(0,8.5rem)_minmax(0,1fr)_3.5rem_2.75rem] items-center gap-x-2 text-left text-[13px] sm:grid-cols-[1.5rem_minmax(0,11rem)_minmax(0,1fr)_4rem_3rem] ${place === t.state ? "bg-panel-3" : "hover:bg-panel-2"}`}
                    >
                      <span className="text-right text-ink-faint">{i + 1}</span>
                      <span className="truncate text-ink">{t.state}</span>
                      <span className="relative flex h-3" aria-hidden="true">
                        <span style={{ width: `${(100 * t.daly) / Math.max(1e-9, factorRanking[0].daly)}%`, background: YLL }} />
                        {usRankFactor && <span className="absolute inset-y-[-2px] w-0.5 bg-ink" style={{ left: `${Math.min(99.5, (100 * usRankFactor.daly) / Math.max(1e-9, factorRanking[0].daly))}%` }} />}
                      </span>
                      <span className="text-right tabular-nums text-ink-dim">{num(t.daly)}</span>
                      <span className="text-right tabular-nums text-ink-faint">{(100 * t.share).toFixed(1)}%</span>
                    </button>
                  ))}
                  {usRankFactor && (
                    <p className="text-[12px] text-ink-faint">
                      <span className="inline-block h-3 w-0.5 bg-ink align-middle" /> the country&apos;s: {num(usRankFactor.daly)} ({(100 * usRankFactor.share).toFixed(1)}%).
                    </p>
                  )}
                </div>
              ) : (
              <div className="space-y-0.5">
                {ranking.map((t, i) => (
                  <button
                    key={t.state}
                    type="button"
                    onClick={() => setPlace(place === t.state ? "" : t.state)}
                    aria-pressed={place === t.state}
                    className={`grid w-full grid-cols-[1.5rem_minmax(0,8.5rem)_minmax(0,1fr)_3.5rem_2.75rem] items-center gap-x-2 text-left text-[13px] sm:grid-cols-[1.5rem_minmax(0,11rem)_minmax(0,1fr)_4rem_3rem] ${place === t.state ? "bg-panel-3" : "hover:bg-panel-2"}`}
                  >
                    <span className="text-right text-ink-faint">{i + 1}</span>
                    <span className="truncate text-ink">{t.state}</span>
                    <span className="flex h-3" aria-hidden="true">
                      <span style={{ width: `${(100 * t.yll) / ranking[0].daly}%`, background: YLL }} />
                      <span style={{ width: `${(100 * t.yld) / ranking[0].daly}%`, background: YLD }} />
                    </span>
                    <span className="text-right tabular-nums text-ink-dim">{num(t.daly)}</span>
                    <span className="text-right tabular-nums text-ink-faint">{times(t.daly / Math.max(1e-9, usTotal))}</span>
                  </button>
                ))}
              </div>
              )}
              <p className="text-[12px] text-ink-faint">
                How a state&apos;s numbers are made: WHO publishes the burden for the country only, so each cause&apos;s years lost to dying early are the country&apos;s times the state&apos;s age-adjusted death rate for it against
                the country&apos;s (NCHS Stats of the States, 2019: 16 causes, and infant deaths for newborns&apos; conditions; U.S. Cancer Statistics for cancer deaths by site and sex, {states?.cancers.span}), and its years
                lived with illness are the country&apos;s times how many of the state&apos;s adults have the condition against the country&apos;s, by age (CDC&apos;s BRFSS survey, 2019: diabetes, depression, COPD, asthma,
                arthritis, kidney disease, heart disease and stroke; drug and alcohol use disorders follow the state&apos;s overdose and liver deaths as a stand-in). Causes with no state figures (back pain, falls&apos; injuries,
                hearing loss, anxiety and most others lived with) stay at the country&apos;s, so states differ less than they truly do. The Global Burden of Disease study estimates every state itself, but its numbers can&apos;t be
                passed on; its 2021 US study (below) ranks them similarly. By a risk factor: the same sums as for the country (below), with the state&apos;s own burden of each disease and its own risk factors.
              </p>
            </details>
          )}
          <div className="space-y-1 border-t-2 border-black pt-2">
            <div className="text-[15px] text-ink">What causes the burden: risk factors</div>
            <p className="text-[13px] text-ink-dim">
              The healthy years each risk factor takes from {who === "F" ? "women" : who === "M" ? "men" : "people"} in {placeName}, a year per 100,000 (all ages): the share of each disease&apos;s DALYs that would go if
              everyone were at the healthiest level. Tap one for the diseases it causes{place ? ` and ${place}'s own figures` : ""}.
              {place &&
                ` In ${place}: its own smoking, weight, exercise, blood pressure, cholesterol, diabetes, heavy drinking, fruit and vegetables (CDC's BRFSS survey, 2019, age-standardised), air (EPA) and overdose deaths (for drugs), and its own burden of each disease; salt, whole grains, nuts, meat and sugary drinks at the country's (no state figures).`}
            </p>
            {factors.map((f) => (
              <div key={f.factor}>
                <button
                  type="button"
                  onClick={() => setOpen(open === f.factor ? null : f.factor)}
                  className={`grid w-full grid-cols-[minmax(0,10rem)_minmax(0,1fr)_5.5rem] items-center gap-x-2 px-1 py-0.5 text-left text-[13px] sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)_6rem] ${open === f.factor ? "bg-panel-3" : "hover:bg-panel-2"}`}
                  aria-expanded={open === f.factor}
                >
                  <span className="truncate text-ink">{f.label}</span>
                  <span className="relative flex h-3" aria-hidden="true">
                    <span style={{ width: `${(100 * f.daly) / topFactor}%`, background: YLL }} />
                    {where && usFactor(f.factor) && <span className="absolute inset-y-[-2px] w-0.5 bg-ink" style={{ left: `${Math.min(99.5, (100 * (usFactor(f.factor)?.daly ?? 0)) / topFactor)}%` }} />}
                  </span>
                  <span className="text-right tabular-nums text-ink-dim">
                    {num(f.daly)} <span className="text-ink-faint">({(100 * f.share).toFixed(1)}%)</span>
                  </span>
                </button>
                {open === f.factor && (
                  <div className="ml-4 space-y-0.5 border-l-2 border-black pl-2 text-[13px] text-ink-dim">
                    {where && states && (
                      <div className="text-ink">
                        {place}: {num(f.daly)} against the country&apos;s {num(usFactor(f.factor)?.daly ?? 0)} ({times(f.daly / Math.max(1e-9, usFactor(f.factor)?.daly ?? 1))}).{" "}
                        <span className="text-ink-dim">{stateExposure(states, place, f.factor) ?? "No state figures for this one: the country's spread of it is used, so only the state's burden of each disease differs."}</span>
                      </div>
                    )}
                    <div className="text-ink-faint">Against {f.healthiest}:</div>
                    {f.byCause.map((c) => (
                      <div key={c.id} className="flex justify-between gap-2">
                        <span>{c.name}</span>
                        <span className="tabular-nums">{num(c.daly)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <p className="text-[12px] text-ink-faint">
              Worked out here the way the Global Burden of Disease study does it (comparative risk assessment): for each disease, age group and sex, the population attributable fraction is 1 minus the relative risk, against the
              average person, of someone at the healthiest level, from the same relative risks and US spreads of each factor as your hero&apos;s risks; times WHO&apos;s DALYs. Alcohol and drug use disorders (drug overdoses among
              them) count wholly to alcohol and drugs, as GBD counts them; salt counts through the blood pressure it adds (from randomised trials of eating less of it); weight, exercise, smoking and food count a share of diabetes
              by their share of new cases, and sugary drinks also the heart disease and stroke diabetes brings. Otherwise it counts only the diseases the hero model has, so it&apos;s a floor: GBD also counts smoking&apos;s tuberculosis and cataracts, weight&apos;s back
              pain and arthritis, alcohol&apos;s injuries, air pollution&apos;s lung cancer, COPD and diabetes, red meat&apos;s heart disease, and blood sugar below the level of diabetes. The diet studies
              are observational, and people who eat well tend to live well in other ways too, so they may overstate it. Its
              2021 US study puts high blood pressure, high blood sugar and tobacco first for deaths, and drug use and alcohol first at 15–49:{" "}
              <a href={GBD_US_2021.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
                {GBD_US_2021.label} ↗
              </a>
              .
            </p>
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
              <li>
                <SheetLinks ids={["healthdalys", "healthcra", "healthrates", "healthsources"]} label="More on each, on a study sheet:" />
              </li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

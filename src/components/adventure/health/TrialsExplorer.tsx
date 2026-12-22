"use client";

import { useEffect, useMemo, useState } from "react";
import { ForestPlot, type ForestRow, type ForestSummary } from "./ForestPlot";
import { SheetLinks } from "./SheetLinks";
import { conditionBurden, loadBurden, type Burden } from "@/lib/health/burden";
import { countedRows, pool, ratioText, reportedRows, riskRatio, treatments, trialsFor, trialsIndex, type Against, type PlotRow, type Trial, type TrialsIndex } from "@/lib/health/trials";
import { STANDARD_CARE, cancerPage, careOf } from "@/lib/health/care";
import { approvalOf, approvalText, dailyMedUrl, drugsAtFdaUrl, loadFda, type FdaData } from "@/lib/health/fda";

type View = "treatment" | "sae" | "death";
const VIEWS: { id: View; label: string }[] = [
  { id: "treatment", label: "By treatment" },
  { id: "sae", label: "Serious side effects" },
  { id: "death", label: "Deaths" },
];
const SHOWN = 15;
const MASKING = ["Open (no one blinded)", "Single-blind", "Double-blind", "Triple-blind", "Quadruple-blind"];
const MEASURE: Record<string, string> = { OR: "odds ratio", RR: "risk ratio", HR: "hazard ratio", IRR: "rate ratio" };
const COMPARED: Record<string, string> = { placebo: "placebo", none: "no treatment or usual care", active: "another treatment", unclear: "the other group" };

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const pct = (a: number, n: number) => (n ? `${((100 * a) / n).toFixed(a / n < 0.1 ? 1 : 0)}%` : "");
const countsText = (c: readonly number[]) => `${c[0].toLocaleString()}/${c[1].toLocaleString()} vs ${c[2].toLocaleString()}/${c[3].toLocaleString()}`;
const monthDay = (d: string) => {
  const t = new Date(`${d}T12:00:00Z`);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
};

/** The rows, heaviest (most precise) first, with the pooled diamond. */
function plotted(rows: PlotRow[], label: (r: PlotRow) => string, sub: (r: PlotRow) => string, all: boolean, pooledLabel?: string): { rows: ForestRow[]; summary: ForestSummary | null; total: number } {
  const p = pooledLabel ? pool(rows.map((r) => r.est)) : null;
  const order = rows.map((r, i) => ({ r, w: p?.weights[i] ?? 1 / (r.est.variance ?? 1e9) })).sort((a, b) => b.w - a.w);
  const shown = all ? order : order.slice(0, SHOWN);
  return {
    total: rows.length,
    rows: shown.map(({ r, w }) => ({ key: r.key, label: label(r), sub: sub(r), est: r.est.est, lo: r.est.lo, hi: r.est.hi, weight: w })),
    summary: p
      ? {
          label: pooledLabel!,
          sub: `${p.k} randomised trials pooled (random effects) · I² ${Math.round(p.i2)}%`,
          est: p.est,
          lo: p.lo,
          hi: p.hi,
        }
      : null,
  };
}

/** A treatment's FDA status (each drug in it) and where it stands in its condition's guideline. */
function DrugCard({ label, area, areaName, fda }: { label: string; area: string; areaName: string; fda: FdaData | null }) {
  const approval = fda ? approvalOf(fda, label) : null;
  const care = careOf(area, label);
  const guideline = STANDARD_CARE[area]?.guideline;
  return (
    <div className="space-y-1 border-2 border-black bg-panel p-2 text-[13px]">
      {!fda ? (
        <p className="text-ink-faint">Looking it up at the FDA…</p>
      ) : !approval?.parts.length ? (
        <p className="text-ink-dim">Not a drug by name (a placebo, usual care, a procedure or a therapy), so there&apos;s no FDA drug approval to show.</p>
      ) : (
        approval.parts.map(({ name, drug }) => (
          <div key={name}>
            <div className="text-ink">
              💊 {cap(name)}:{" "}
              {drug ? (
                <span style={{ color: "#40a060" }}>{approvalText(drug)}</span>
              ) : (
                <span className="text-ink-dim">not found in Drugs@FDA under this name</span>
              )}
            </div>
            {drug?.i && <p className="text-[12px] text-ink-dim">Its label: &ldquo;{drug.i}&rdquo;</p>}
            {drug && (
              <div className="flex flex-wrap gap-x-3 text-[12px]">
                <a href={drugsAtFdaUrl(drug)} target="_blank" rel="noopener noreferrer" className="text-ink-faint underline decoration-dotted">
                  Drugs@FDA ({drug.a}) ↗
                </a>
                {dailyMedUrl(drug) && (
                  <a href={dailyMedUrl(drug)!} target="_blank" rel="noopener noreferrer" className="text-ink-faint underline decoration-dotted">
                    Full label (DailyMed) ↗
                  </a>
                )}
              </div>
            )}
          </div>
        ))
      )}
      {care && guideline && (
        <p className="text-ink-dim">
          {care === "first" ? "⭐ A first choice" : care === "also" ? "✓ Recommended for some (a second choice, an add-on, or for particular people)" : "Not among the drugs recommended"} for {areaName.toLowerCase()} in the{" "}
          <a href={guideline.url} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
            {guideline.label} ↗
          </a>
          {care === "not" ? ": it may be newer than the guideline, approved for something else, or still being tested." : "."}
        </p>
      )}
      <p className="text-[11px] text-ink-faint">
        FDA approval means approved for at least one use, which its label states; not necessarily this condition: trials often test approved drugs for new uses. Drugs still known by a code name, vaccines, blood products and
        gene therapies aren&apos;t in Drugs@FDA. {fda?.source}.
      </p>
    </div>
  );
}

/** One trial's record, for the row picked. */
function TrialDetail({ row }: { row: PlotRow }) {
  const t = row.trial;
  const e = row.effect;
  const c = row.counts;
  const rr = c ? riskRatio(c) : null;
  const nnt = rr && Math.abs(rr.rd) > 0.01 ? Math.ceil(100 / Math.abs(rr.rd)) : null;
  const facts: [string, string][] = [
    ["Design", `🧪 Randomised${t.ph ? ` · phase ${t.ph}` : ""} · ${MASKING[t.mk] ?? "blinding not said"}`],
    ["People enrolled", t.n.toLocaleString()],
    ["Started", t.y ? String(t.y) : "Not said"],
    ["Sponsor", `${t.sp}${t.sc ? ` (${t.sc === "nih" ? "NIH" : t.sc === "fed" ? "U.S. government" : t.sc})` : ""}`],
    ["Outcome", `${e.o}${e.tf ? ` · over ${e.tf}` : ""}`],
    ["Compared", `${cap(t.gn[e.g[0]] ?? e.dr)} vs ${t.gn[e.g[1]] ?? COMPARED[e.cmp]}${row.arms > 1 ? ` (${row.arms} treatment groups combined against one ${COMPARED[e.cmp]} group)` : ""}`],
  ];
  return (
    <div className="space-y-2 border-2 border-black bg-panel-2 p-3 text-[14px]">
      <div>
        <a href={`https://clinicaltrials.gov/study/${t.id}`} target="_blank" rel="noopener noreferrer" className="text-ink underline decoration-dotted">
          {t.ac ? `${t.ac}: ` : ""}
          {t.t} ↗
        </a>
        <div className="text-[12px] text-ink-faint">{t.id} on ClinicalTrials.gov</div>
      </div>
      <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[auto_1fr]">
        {facts.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-ink-faint">{k}</dt>
            <dd className="text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {c ? (
        <p className="text-ink-dim">
          {c[0].toLocaleString()} of {c[1].toLocaleString()} ({pct(c[0], c[1])}) had it on the treatment, against {c[2].toLocaleString()} of {c[3].toLocaleString()} ({pct(c[2], c[3])}) on {COMPARED[e.cmp]}. Odds ratio{" "}
          <b className="text-ink">{ratioText(row.est.est)}</b> (95% CI {ratioText(row.est.lo)}–{ratioText(row.est.hi)})
          {rr && Number.isFinite(rr.rr) ? `; risk ratio ${ratioText(rr.rr)}; a difference of ${rr.rd >= 0 ? "+" : ""}${rr.rd.toFixed(1)} percentage points` : ""}
          {nnt ? `: one ${rr!.rd > 0 ? "more" : "fewer"} person had it for every ${nnt.toLocaleString()} treated.` : "."}
        </p>
      ) : (
        <p className="text-ink-dim">
          The trial&apos;s own analysis reported a {MEASURE[e.m ?? "OR"]} of <b className="text-ink">{ratioText(row.est.est)}</b> (95% CI {ratioText(row.est.lo)}–{ratioText(row.est.hi)}){e.p ? `, p = ${e.p}` : ""}. Which group it
          counted as the reference isn&apos;t always clear from the record; ClinicalTrials.gov has the details.
        </p>
      )}
    </div>
  );
}

/**
 * What treatments do, from clinical trials: pick a condition, then see its randomised trials on forest plots (a treatment's
 * main results, serious side effects, or deaths, against a placebo or no treatment), pooled where the outcome is the same,
 * and tap a trial for its record.
 */
export function TrialsExplorer() {
  const [index, setIndex] = useState<TrialsIndex | null>(null);
  const [burden, setBurden] = useState<Burden | null>(null);
  const [area, setArea] = useState("heart");
  const [loaded, setLoaded] = useState<{ area: string; trials: Trial[] } | null>(null);
  const [view, setView] = useState<View>("treatment");
  const [drug, setDrug] = useState<string | null>(null);
  const [against, setAgainst] = useState<Against>("inactive");
  const [picked, setPicked] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [fda, setFda] = useState<FdaData | null>(null);

  useEffect(() => {
    let live = true;
    void trialsIndex().then((i) => {
      if (live) setIndex(i);
    });
    void loadFda().then((d) => {
      if (live) setFda(d);
    });
    void loadBurden().then((b) => {
      if (live) setBurden(b);
    });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    let live = true;
    void trialsFor(area).then((t) => {
      if (live) setLoaded({ area, trials: t });
    });
    return () => {
      live = false;
    };
  }, [area]);

  const trials = loaded?.area === area ? loaded.trials : null;
  const drugs = useMemo(() => (trials ? treatments(trials, view === "treatment" ? against : "inactive") : []), [trials, view, against]);
  const theDrug = drug && drugs.some(([d]) => d === drug) ? drug : (drugs[0]?.[0] ?? null);
  // Each condition's US burden (DALYs a year per 100,000), where WHO has a cause for it: the biggest first in each group.
  const dalys = useMemo(() => new Map((index?.areas ?? []).map((a) => [a.id, burden ? conditionBurden(burden, a.id) : null])), [index, burden]);
  const groups = useMemo(() => {
    const out = new Map<string, TrialsIndex["areas"]>();
    for (const a of index?.areas ?? []) out.set(a.group, [...(out.get(a.group) ?? []), a]);
    return [...out].map(([g, areas]): [string, TrialsIndex["areas"]] => [g, [...areas].sort((x, y) => (dalys.get(y.id) ?? -1) - (dalys.get(x.id) ?? -1) || y.trials - x.trials)]);
  }, [index, dalys]);

  const plots = useMemo(() => {
    if (!trials) return [];
    const who = (r: PlotRow) => `${r.trial.ac ? `${r.trial.ac} · ` : ""}${cap(r.effect.dr || r.trial.gn[r.effect.g[0]] || "Treatment")}`;
    const counted = (r: PlotRow) => `${r.counts ? countsText(r.counts) : ""}${r.trial.y ? ` · ${r.trial.y}` : ""}`;
    if (view === "treatment") {
      if (!theDrug) return [];
      const mine = (e: { dr: string }) => e.dr === theDrug;
      const active = against === "active";
      const vs = (r: PlotRow) => (active ? ` · vs ${r.trial.gn[r.effect.g[1]] ?? "another treatment"}` : "");
      const main = countedRows(trials, (e) => mine(e) && e.k === "p", true, against);
      const have = new Set(main.map((r) => `${r.trial.id}|${r.effect.o}`));
      const rep = reportedRows(trials, (e) => mine(e) && e.k === "p", against).filter((r) => !have.has(`${r.trial.id}|${r.effect.o}`));
      // Against other treatments, each trial's comparison differs: shown, not pooled.
      const pooled = active ? undefined : `${cap(theDrug)}, pooled`;
      return [
        {
          title: "Main results",
          note: "Each trial's main (primary) outcomes. They differ from trial to trial, so they aren't pooled. Odds ratios worked out from the counts; where a trial gave only its own ratio, that's shown, marked.",
          measure: "Ratio",
          ...plotted(
            [...main, ...rep],
            (r) => cap(r.effect.o),
            (r) => `${r.trial.ac ?? r.trial.id} · ${r.counts ? countsText(r.counts) : `${r.effect.m} as reported`}${vs(r)}`,
            all,
          ),
        },
        {
          title: "Serious side effects",
          note: active
            ? "People with any serious adverse event, as every trial reports them. Each trial compared it with a different treatment, so they aren't pooled."
            : "People with any serious adverse event, as every trial reports them: the same outcome in each trial, so pooled.",
          measure: "Odds ratio",
          ...plotted(countedRows(trials, (e) => mine(e) && e.k === "sae", false, against), (r) => `${who(r)}${vs(r)}`, counted, all, pooled),
        },
        {
          title: "Deaths",
          note: "Deaths from any cause during the trial.",
          measure: "Odds ratio",
          ...plotted(countedRows(trials, (e) => mine(e) && e.k === "death", false, against), (r) => `${who(r)}${vs(r)}`, counted, all, pooled),
        },
      ];
    }
    const kind = view;
    return [
      {
        title: kind === "sae" ? "Serious side effects, every treatment against placebo" : "Deaths, every treatment against placebo",
        note:
          kind === "sae"
            ? "One row a trial: people with any serious adverse event on the treatment against on placebo or no treatment. Pooled, it says whether the treatments tried for this condition, taken together, brought more serious side effects."
            : "One row a trial: deaths from any cause during the trial. Pooled, it says whether the treatments tried for this condition, taken together, changed how many died.",
        measure: "Odds ratio",
        ...plotted(countedRows(trials, (e) => e.k === kind), who, counted, all, "All treatments, pooled"),
      },
    ];
  }, [trials, view, theDrug, all, against]);

  const pickedRow = useMemo(() => {
    if (!picked || !trials) return null;
    const rows = (["inactive", "active"] as const).flatMap((a) => [...countedRows(trials, () => true, true, a), ...reportedRows(trials, () => true, a)]);
    return rows.find((r) => r.key === picked) ?? null;
  }, [picked, trials]);

  const info = index?.areas.find((a) => a.id === area);
  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-[17px] text-ink">🧪 What treatments do: clinical trials</h3>
        {index && (
          <p className="text-[14px] text-ink-dim">
            {index.trials.toLocaleString()} trials with posted results on ClinicalTrials.gov ({index.randomised.toLocaleString()} randomised), {index.inAreas.toLocaleString()} of them on one of these {index.areas.length} conditions.
            Retrieved {monthDay(index.retrieved)}.
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          className="w-full min-w-0 max-w-full border-2 border-black bg-panel px-1 py-1 text-[15px]"
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            setDrug(null);
            setPicked(null);
            setAll(false);
          }}
          aria-label="Condition"
        >
          {groups.map(([g, areas]) => (
            <optgroup key={g} label={g}>
              {areas.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.trials.toLocaleString()} trials{dalys.get(a.id) ? ` · ${Math.round(dalys.get(a.id)!).toLocaleString()} DALYs/100k` : ""})
                </option>
              ))}
            </optgroup>
          ))}
          {!groups.length && <option value="heart">Coronary heart disease</option>}
        </select>
      </div>
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="What to show">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            className={`btn btn-sm tile ${view === v.id ? "tile-locked" : "tile-dark"}`}
            onClick={() => {
              setView(v.id);
              setPicked(null);
              setAll(false);
            }}
          >
            {v.label}
          </button>
        ))}
      </div>
      {!trials ? (
        <p className="text-[15px] text-ink-faint">Loading the trials…</p>
      ) : (
        <>
          {info && (
            <p className="text-[14px] text-ink-dim">
              {info.name}: {info.trials.toLocaleString()} trials with results, {info.randomised.toLocaleString()} of them randomised.
              {dalys.get(info.id) ? ` In the United States it takes ${Math.round(dalys.get(info.id)!).toLocaleString()} healthy years a year per 100,000 people (DALYs, WHO 2019).` : ""} Only randomised trials (not crossovers) go on
              these plots.
            </p>
          )}
          {STANDARD_CARE[area] ? (
            <div className="border-2 border-black bg-panel-2 p-2 text-[13px]">
              <div className="text-ink">🏥 Standard of care</div>
              <p className="text-ink-dim">{STANDARD_CARE[area].summary}</p>
              <a href={STANDARD_CARE[area].guideline.url} target="_blank" rel="noopener noreferrer" className="text-[12px] text-ink-faint underline decoration-dotted">
                {STANDARD_CARE[area].guideline.label} ↗
              </a>
              <p className="text-[11px] text-ink-faint">What the guideline recommends for most adults, for learning: a person&apos;s own treatment is for them and their clinician. ⭐ marks its first choices among the treatments below.</p>
            </div>
          ) : cancerPage(area) ? (
            <div className="border-2 border-black bg-panel-2 p-2 text-[13px]">
              <div className="text-ink">🏥 Standard of care</div>
              <p className="text-ink-dim">
                A cancer&apos;s treatment turns on its exact type, how far it has spread (its stage) and its markers (genes and proteins in the tumour), so there&apos;s no one list. The National Cancer Institute sets it out, from
                its overview to the treatment summaries doctors use (PDQ):{" "}
                <a href={cancerPage(area)!} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
                  NCI: {info?.name ?? "this cancer"} ↗
                </a>
              </p>
            </div>
          ) : null}
          {view === "treatment" && (
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Compared with">
              {(
                [
                  ["inactive", "vs placebo or nothing"],
                  ["active", "vs another treatment"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={against === id}
                  className={`btn btn-sm tile ${against === id ? "tile-locked" : "tile-dark"}`}
                  onClick={() => {
                    setAgainst(id);
                    setDrug(null);
                    setPicked(null);
                    setAll(false);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {view === "treatment" && (
            <select
              className="w-full min-w-0 max-w-full border-2 border-black bg-panel px-1 py-1 text-[15px]"
              value={theDrug ?? ""}
              onChange={(e) => {
                setDrug(e.target.value);
                setPicked(null);
                setAll(false);
              }}
              aria-label="Treatment"
            >
              {drugs.slice(0, 80).map(([d, n]) => {
                const care = careOf(area, d);
                const approved = fda ? approvalOf(fda, d).approved : false;
                return (
                  <option key={d} value={d}>
                    {cap(d)} ({n} {n === 1 ? "trial" : "trials"}){approved ? " · FDA ✓" : ""}
                    {care === "first" ? " · ⭐ first choice" : care === "also" ? " · ✓ guideline" : ""}
                  </option>
                );
              })}
            </select>
          )}
          {view === "treatment" && theDrug && <DrugCard label={theDrug} area={area} areaName={info?.name ?? area} fda={fda} />}
          {plots.map((p) => (
            <div key={p.title} className="space-y-1">
              <div className="text-[15px] text-ink">{p.title}</div>
              <p className="text-[12px] text-ink-faint">{p.note}</p>
              {p.rows.length ? (
                <ForestPlot
                  rows={p.rows}
                  summary={p.summary}
                  measure={p.measure}
                  left={view === "treatment" && against === "active" ? "Fewer on this one" : "Fewer on treatment"}
                  right={view === "treatment" && against === "active" ? "More on this one" : "More on treatment"}
                  picked={picked}
                  onPick={(k) => setPicked(picked === k ? null : k)}
                />
              ) : (
                <p className="text-[14px] text-ink-faint">No randomised trials with this against a placebo or no treatment.</p>
              )}
              {p.total > p.rows.length && (
                <button type="button" className="text-[13px] text-ink-dim underline decoration-dotted" onClick={() => setAll(true)}>
                  Show all {p.total.toLocaleString()} (showing the {p.rows.length} most precise)
                </button>
              )}
              {pickedRow && p.rows.some((r) => r.key === pickedRow.key) && <TrialDetail row={pickedRow} />}
            </div>
          ))}
          <details className="text-[14px] text-ink-dim">
            <summary className="cursor-pointer text-ink">How to read a forest plot</summary>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>Each row is a trial. The square is its estimate; the line through it is the 95% confidence interval, the range the true value probably lies in. Bigger squares count for more.</li>
              <li>
                The <b>odds ratio</b> compares the odds of having the outcome on the treatment with the odds on placebo. 1 means no difference; 0.5 means half the odds; 2, double. When few people have the outcome it&apos;s close to
                the risk ratio (how many times as likely).
              </li>
              <li>A line that crosses 1 means the trial couldn&apos;t tell the treatment from placebo for that outcome.</li>
              <li>
                The ◆ diamond pools the trials: its middle is the combined estimate, its width the interval. &ldquo;Random effects&rdquo; lets the true effect differ from trial to trial; I² is how much of the spread between
                trials is real difference rather than chance (0% none, over 50% a lot).
              </li>
              <li>Whether fewer is better depends on the outcome: fewer deaths or side effects is good; fewer people getting better is not.</li>
              <li>
                <SheetLinks ids={["healthmeta", "healthuncertainty", "healthmeasures", "healthtrials", "healthevidence"]} label="More on each, on a study sheet:" />
              </li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

"use client";

import { oneOf, useRemembered } from "@/lib/remember";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ForestPlot, type ForestRow, type ForestSummary } from "./ForestPlot";
import { MeasureChart, type PooledMeasure } from "./MeasureChart";
import { SheetLinks } from "./SheetLinks";
import { conditionBurden, loadBurden, type Burden } from "@/lib/health/burden";
import {
  FAMILIES,
  countedRows,
  isTimeToEvent,
  mantelHaenszel,
  measuredRows,
  pool,
  poolDifferences,
  ratioText,
  reportedRows,
  riskRatio,
  treatments,
  trialsFor,
  trialsIndex,
  valueText,
  type Against,
  type MeasureFamily,
  type MeasureRow,
  type PlotRow,
  type Trial,
  type TrialEffect,
  type TrialsIndex,
} from "@/lib/health/trials";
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
/** "12/300 vs 20/298"; "≈" where the counts were worked out here from a posted percentage or proportion. */
const countsText = (c: readonly number[], derived?: boolean) => `${derived ? "≈" : ""}${c[0].toLocaleString()}/${c[1].toLocaleString()} vs ${c[2].toLocaleString()}/${c[3].toLocaleString()}`;
const MEASURE_ORDER = ["HR", "OR", "RR", "IRR"] as const;

/** Pooled odds ratios for people counted (deaths, serious side effects), one a kind of comparison (placebo; no treatment
 * or usual care): Mantel–Haenszel without zero corrections as the estimate, with the random-effects estimate and its
 * prediction interval alongside as a check. */
function countedSummaries(rows: PlotRow[], dropped: PlotRow[]): ForestSummary[] {
  const groups: [string, (cmp: string) => boolean][] = [
    ["against placebo", (c) => c === "placebo"],
    ["against no treatment or usual care", (c) => c === "none"],
  ];
  return groups.flatMap(([name, isIt]) => {
    const rs = rows.filter((r) => isIt(r.effect.cmp) && r.counts);
    const none = dropped.filter((r) => isIt(r.effect.cmp)).length;
    if (rs.length < 2) return [];
    const mh = mantelHaenszel(rs.map((r) => r.counts!));
    if (!mh) return [];
    const re = pool(rs.map((r) => r.est));
    return [
      {
        label: `Pooled ${name}`,
        sub:
          `${mh.k} trials, Mantel–Haenszel (no zero correction)${none ? `; ${none} more had none in either group, which adds nothing` : ""} · I² ${Math.round(mh.i2)}%` +
          (re ? ` · random effects ${ratioText(re.est)} (${ratioText(re.lo)}–${ratioText(re.hi)})${re.pi ? `, a new trial ${ratioText(re.pi[0])}–${ratioText(re.pi[1])}` : ""}` : ""),
        est: mh.est,
        lo: mh.lo,
        hi: mh.hi,
      },
    ];
  });
}
const monthDay = (d: string) => {
  const t = new Date(`${d}T12:00:00Z`);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
};

/** The rows in order (by `tier` first if given: ⭐ first choices, then FDA-approved drugs, then the rest; then newest trial
 * first; then the most precise), squares sized by precision, with any pooled diamonds. */
function plotted(
  rows: PlotRow[],
  label: (r: PlotRow) => string,
  sub: (r: PlotRow) => string,
  all: boolean,
  summaries: ForestSummary[] = [],
  tier?: (r: PlotRow) => number,
): { rows: ForestRow[]; summary: ForestSummary[]; total: number } {
  const order = rows
    .map((r) => ({ r, w: 1 / (r.est.variance ?? 1e9) }))
    .sort((a, b) => (tier ? tier(a.r) - tier(b.r) : 0) || (b.r.trial.y || 0) - (a.r.trial.y || 0) || b.w - a.w);
  const shown = all ? order : order.slice(0, SHOWN);
  return {
    total: rows.length,
    rows: shown.map(({ r, w }) => ({ key: r.key, label: label(r), sub: sub(r), est: r.est.est, lo: r.est.lo, hi: r.est.hi, weight: w })),
    summary: summaries,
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

/** A trial's design and what a row compares. */
function trialFacts(t: Trial, e: TrialEffect, arms: number): [string, string][] {
  return [
    ["Design", `🧪 Randomised${t.ph ? ` · phase ${t.ph}` : ""} · ${MASKING[t.mk] ?? "blinding not said"}`],
    ["People enrolled", t.n.toLocaleString()],
    ["Started", t.y ? String(t.y) : "Not said"],
    ["Sponsor", `${t.sp}${t.sc ? ` (${t.sc === "nih" ? "NIH" : t.sc === "fed" ? "U.S. government" : t.sc})` : ""}`],
    ["Outcome", `${e.o}${e.tf ? ` · over ${e.tf}` : ""}`],
    ["Compared", `${cap(t.gn[e.g[0]] ?? e.dr)} vs ${t.gn[e.g[1]] ?? COMPARED[e.cmp]}${arms > 1 ? ` (${arms} treatment groups combined against one ${COMPARED[e.cmp]} group)` : ""}`],
  ];
}

/** The trial's title, link and facts. */
function TrialHead({ t, facts }: { t: Trial; facts: [string, string][] }) {
  return (
    <>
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
    </>
  );
}

const MEAN_KIND = { mean: "Average", ls: "Adjusted average (least-squares mean)", median: "Middle value (median)" } as const;

/** One trial's measured result, for the row picked. */
function MeasureDetail({ row, family }: { row: MeasureRow; family?: MeasureFamily }) {
  const t = row.trial;
  const e = row.effect;
  const unit = family?.unit ?? e.u ?? "";
  const sign = (x: number) => `${x > 0 ? "+" : ""}${valueText(x)}`;
  return (
    <div className="space-y-2 border-2 border-black bg-panel-2 p-3 text-[14px]">
      <TrialHead t={t} facts={trialFacts(t, e, row.arms)} />
      <p className="text-ink-dim">
        {MEAN_KIND[e.pt ?? "mean"]} {e.ch ? "change from the start" : "at the end"}: <b className="text-ink">{sign(row.treated)}</b> on the treatment ({row.people[0].toLocaleString()} people) against{" "}
        <b className="text-ink">{sign(row.compared)}</b> on {COMPARED[e.cmp]} ({row.people[1].toLocaleString()}), in {e.fx ? e.u : unit}:{" "}
        {row.arms > 1 ? "as posted, the treatment groups combined here (weighted by people)" : "exactly as posted"}.{" "}
        {row.posted ? (
          <>
            The trial&apos;s own analysis posted a difference of <b className="text-ink">{sign(row.posted.d)}</b> ({row.posted.level}% CI {valueText(row.posted.lo)} to {valueText(row.posted.hi)})
            {row.posted.reversed
              ? `, as ${COMPARED[e.cmp]} minus treatment (its sign is the opposite of the groups' own difference): the same as treatment minus ${COMPARED[e.cmp]} of ${sign(-row.posted.d)}.`
              : ", as posted (often adjusted for where people started)."}
          </>
        ) : row.from === "groups" ? (
          <>
            Worked out here: the difference, <b className="text-ink">{sign(row.diff)}</b> (95% CI {valueText(row.lo!)} to {valueText(row.hi!)}), from the two groups&apos; values and their standard errors (themselves worked out
            from the posted spread).
          </>
        ) : (
          <>
            Worked out here: the difference, <b className="text-ink">{sign(row.diff)}</b>, with no interval, as the trial posted {e.pt === "median" ? "medians" : "no spread"}.
          </>
        )}
      </p>
      {e.ni === 1 && (
        <p className="text-[13px] text-ink-dim">
          The trial&apos;s analysis was for <b>non-inferiority</b>: built to show the treatment is no worse than the comparison by more than a set margin. Its interval crossing 0 is no failure; what matters is that it stays
          inside the margin (its record says what that was).
        </p>
      )}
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
  return (
    <div className="space-y-2 border-2 border-black bg-panel-2 p-3 text-[14px]">
      <TrialHead t={t} facts={trialFacts(t, e, row.arms)} />
      {c ? (
        <p className="text-ink-dim">
          {c[0].toLocaleString()} of {c[1].toLocaleString()} ({pct(c[0], c[1])}) had it on the treatment, against {c[2].toLocaleString()} of {c[3].toLocaleString()} ({pct(c[2], c[3])}) on {COMPARED[e.cmp]}
          {e.np ? " (counts worked out here from the percentages the trial posted)" : row.arms > 1 ? " (as posted, the treatment groups added together here)" : " (as posted)"}. Worked out here from those:{" "}
          {row.measure === "RR" ? "risk ratio" : "odds ratio"} <b className="text-ink">{ratioText(row.est.est)}</b> (95% CI {ratioText(row.est.lo)}–{ratioText(row.est.hi)})
          {row.measure === "RR"
            ? rr
              ? `; a difference of ${rr.rd >= 0 ? "+" : ""}${rr.rd.toFixed(1)} percentage points`
              : ""
            : rr && Number.isFinite(rr.rr)
              ? `; risk ratio ${ratioText(rr.rr)}; a difference of ${rr.rd >= 0 ? "+" : ""}${rr.rd.toFixed(1)} percentage points`
              : ""}
          {nnt ? `: one ${rr!.rd > 0 ? "more" : "fewer"} person had it for every ${nnt.toLocaleString()} treated.` : "."}
        </p>
      ) : (
        <p className="text-ink-dim">
          The trial&apos;s own analysis posted a {MEASURE[e.m ?? "OR"]} of <b className="text-ink">{ratioText(row.est.est)}</b> ({row.est.level ?? 95}% CI {ratioText(row.est.lo)}–{ratioText(row.est.hi)}
          {e.ci && e.ci[2] && e.ci[2] !== 95 ? `: a ${e.ci[2]}% interval, as posted` : ", as posted"}){e.p ? `, p = ${e.p}` : ""}. Which group it counted as the reference isn&apos;t always clear from the
          record; ClinicalTrials.gov has the details.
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
  const [area, setArea] = useRemembered("trials.area", "heart");
  const [loaded, setLoaded] = useState<{ area: string; trials: Trial[] } | null>(null);
  const [view, setView] = useRemembered<View>("trials.view", "treatment", { read: oneOf(VIEWS.map((v) => v.id)) });
  const [drug, setDrug] = useRemembered<string | null>("trials.drug", null);
  const [against, setAgainst] = useRemembered<Against>("trials.against", "inactive");
  const [picked, setPicked] = useRemembered<string | null>("trials.picked", null);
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
  /** 0: a first choice in the condition's guideline; 1: an FDA-approved drug (every drug in it); 2: the rest. */
  const tiers = useMemo(() => {
    const names = new Set((trials ?? []).flatMap((t) => t.e.map((e) => e.dr)));
    return new Map([...names].map((d) => [d, careOf(area, d) === "first" ? 0 : fda && approvalOf(fda, d).approved ? 1 : 2]));
  }, [trials, area, fda]);
  const tierOf = useCallback((d: string) => tiers.get(d) ?? 2, [tiers]);
  // ⭐ first choices, then FDA-approved drugs, then the rest; in each, the most recently tested first (then the most tested).
  const drugs = useMemo(
    () => (trials ? treatments(trials, view === "treatment" ? against : "inactive").sort((a, b) => tierOf(a[0]) - tierOf(b[0]) || b[3] - a[3] || b[1] - a[1] || a[0].localeCompare(b[0])) : []),
    [trials, view, against, tierOf],
  );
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
    const counted = (r: PlotRow) => `${r.counts ? countsText(r.counts, r.effect.np === 1) : ""}${r.trial.y ? ` · ${r.trial.y}` : ""}`;
    const countedFrom =
      "Posted by the trials: the counts (≈ where worked out here from a posted percentage). Worked out here: each odds ratio and its 95% interval (Woolf's; ½ added to every cell when one is 0).";
    if (view === "treatment") {
      if (!theDrug) return [];
      const mine = (e: { dr: string }) => e.dr === theDrug;
      const active = against === "active";
      const vs = (r: PlotRow) => (active ? ` · vs ${r.trial.gn[r.effect.g[1]] ?? "another treatment"}` : "");
      // Main outcomes counting people: risk ratios (common outcomes make odds ratios look bigger than they are); outcomes timed
      // to an event are left to the trial's own hazard ratio.
      const main = countedRows(trials, (e) => mine(e) && e.k === "p" && !isTimeToEvent(e.o), true, against, undefined, "RR");
      const have = new Set(main.map((r) => `${r.trial.id}|${r.effect.o}`));
      const rep = reportedRows(trials, (e) => mine(e) && e.k === "p", against).filter((r) => !have.has(`${r.trial.id}|${r.effect.o}`));
      // Serious side effects and deaths: pooled against placebo and against no treatment separately (not against other
      // treatments, where each trial's comparison differs).
      const safety = (k: "sae" | "death") => {
        const dropped: PlotRow[] = [];
        const rows = countedRows(trials, (e) => mine(e) && e.k === k, false, against, dropped);
        return plotted(rows, (r) => `${who(r)}${vs(r)}`, counted, all, active ? [] : countedSummaries(rows, dropped));
      };
      const pooledNote = active
        ? " Each trial compared it with a different treatment, so they aren't pooled."
        : " Pooled (◆) against placebo, and separately against no treatment or usual care, by Mantel–Haenszel: the method for rare events, with no ½ added to empty cells; trials with none in either group add nothing. The random-effects estimate (REML, Hartung–Knapp) and where a new trial would probably fall are given alongside. Exploratory: only trials that posted results on ClinicalTrials.gov, with no check of each trial's risk of bias, and of different lengths.";
      return [
        {
          title: "Main results: people counted",
          note: `Each trial's main (primary) outcomes that count people, newest trials first: how many times as likely the outcome was on the treatment (the risk ratio). They differ from trial to trial, so they aren't pooled. Outcomes timed to an event ("time to first…") aren't here: counts leave out how long people were followed, so the trial's own hazard ratio (below, where it posted one) is shown instead. Posted by the trials: the counts (≈ where worked out here from a posted percentage). Worked out here: each risk ratio and its 95% interval (Katz's; ½ added when a group had none).`,
          measure: "Risk ratio",
          ...plotted(
            main,
            (r) => cap(r.effect.o),
            (r) => `${r.trial.ac ?? r.trial.id}${r.trial.y ? ` · ${r.trial.y}` : ""} · ${r.counts ? countsText(r.counts, r.effect.np === 1) : ""}${vs(r)}`,
            all,
          ),
        },
        // The trials' own ratios: one plot a measure, never two measures on one scale.
        ...MEASURE_ORDER.map((m) => ({
          title: `Main results, as the trials reported them: ${MEASURE[m]}s`,
          note: `${cap(MEASURE[m])}s the trials' own analyses posted, where they didn't post counts. Exactly as the trials posted them: each ratio and its interval (marked where the interval is 90% or 99%, as posted). The record doesn't always say which group was the reference, so a ratio may be the other way round: read the trial's record before trusting its direction.`,
          measure: `${cap(MEASURE[m])}, as reported`,
          left: "Below 1",
          right: "Above 1",
          ...plotted(
            rep.filter((r) => r.effect.m === m),
            (r) => cap(r.effect.o),
            (r) => `${r.trial.ac ?? r.trial.id}${r.trial.y ? ` · ${r.trial.y}` : ""}${r.est.level ? ` · ${r.est.level}% interval, as posted` : ""}${vs(r)}`,
            all,
          ),
          hideEmpty: true,
        })),
        {
          title: "Serious side effects",
          note: `People with any serious adverse event, as every trial reports them (its adverse-event table, as posted).${pooledNote} ${countedFrom}`,
          measure: "Odds ratio",
          ...safety("sae"),
        },
        {
          title: "Deaths",
          note: `Deaths from any cause during the trial (its all-cause mortality table, as posted).${pooledNote} ${countedFrom}`,
          measure: "Odds ratio",
          ...safety("death"),
        },
      ];
    }
    const kind = view;
    return [
      {
        title: kind === "sae" ? "Serious side effects, every treatment against placebo" : "Deaths, every treatment against placebo",
        note: `One row a trial: ${kind === "sae" ? "people with any serious adverse event" : "deaths from any cause during the trial"} on the treatment against on placebo or no treatment. ⭐ First-choice treatments first, then FDA-approved drugs, then the rest; newest trials first in each. Different treatments aren't pooled together (one diamond for unlike drugs would mean little): pick one under By treatment for its pooled estimate. ${countedFrom}`,
        measure: "Odds ratio",
        ...plotted(
          countedRows(trials, (e) => e.k === kind),
          (r) => `${tierOf(r.effect.dr) === 0 ? "⭐ " : ""}${who(r)}${tierOf(r.effect.dr) <= 1 ? " · FDA ✓" : ""}`,
          counted,
          all,
          [],
          (r) => tierOf(r.effect.dr),
        ),
      },
    ];
  }, [trials, view, theDrug, all, against, tierOf]);

  // Measured main results: one chart a measure many trials share (in its unit, pooled against placebo or nothing), and the rest
  // each on its own scale; newest trials first.
  const measures = useMemo(() => {
    if (!trials || view !== "treatment" || !theDrug) return { groups: [], other: [] as MeasureRow[] };
    const rows = measuredRows(trials, (e) => e.dr === theDrug && e.k === "p", against).sort(
      (a, b) => (b.trial.y || 0) - (a.trial.y || 0) || b.people[0] + b.people[1] - (a.people[0] + a.people[1]),
    );
    const byFamily = new Map<string, MeasureRow[]>();
    const other: MeasureRow[] = [];
    for (const r of rows) {
      if (r.effect.f && FAMILIES[r.effect.f]) {
        // A change from the start if its title says so, or if a value is below 0 (none of these measures can be, at the end);
        // means and medians apart (different measures).
        const change = r.effect.ch === 1 || r.treated < 0 || r.compared < 0 ? 1 : 0;
        // Posted in another unit than the family's (HbA1c in mmol/mol, say): charted apart, in that unit, never converted.
        const key = `${r.effect.f}|${change}|${r.effect.pt === "median" ? "median" : "mean"}|${r.effect.fx ? r.effect.u : ""}`;
        byFamily.set(key, [...(byFamily.get(key) ?? []), r]);
      } else other.push(r);
    }
    const groups = [...byFamily]
      .map(([key, rs]) => {
        const [f, ch, kind, postedUnit] = key.split("|");
        // Pooled against placebo, and separately against no treatment or usual care; medians aren't (no standard error).
        const pooled: PooledMeasure[] =
          against === "inactive" && kind === "mean"
            ? (
                [
                  ["Pooled against placebo", "placebo"],
                  ["Pooled against no treatment or usual care", "none"],
                ] as const
              ).flatMap(([label, cmp]) => {
                const p = poolDifferences(rs.filter((r) => r.effect.cmp === cmp));
                return p ? [{ label, ...p }] : [];
              })
            : [];
        const family = postedUnit ? { ...FAMILIES[f], unit: postedUnit } : FAMILIES[f];
        return { key, family, change: ch === "1", median: kind === "median", rows: rs, pooled };
      })
      .sort((a, b) => b.rows.length - a.rows.length);
    return { groups, other };
  }, [trials, view, theDrug, against]);
  const pickedMeasure = useMemo(() => [...measures.groups.flatMap((g) => g.rows), ...measures.other].find((r) => r.key === picked) ?? null, [measures, picked]);
  const comparedName = against === "active" ? "the other treatment" : "placebo or none";

  const pickedRow = useMemo(() => {
    if (!picked || !trials) return null;
    const rows = (["inactive", "active"] as const).flatMap((a) => [
      ...countedRows(trials, (e) => e.k === "p", true, a, undefined, "RR"),
      ...countedRows(trials, (e) => e.k !== "p", true, a),
      ...reportedRows(trials, () => true, a),
    ]);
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
            Retrieved {monthDay(index.retrieved)}. Another {index.leftOutChina.toLocaleString()} run only in China are left out.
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
              {drugs.slice(0, 120).map(([d, n, first, last]) => {
                const care = careOf(area, d);
                const approved = fda ? approvalOf(fda, d).approved : false;
                return (
                  <option key={d} value={d}>
                    {care === "first" ? "⭐ " : ""}
                    {cap(d)} ({n} {n === 1 ? "trial" : "trials"}
                    {last ? `, ${first === last ? last : `${first}–${last}`}` : ""}){approved ? " · FDA ✓" : ""}
                    {care === "first" ? " · first choice" : care === "also" ? " · ✓ guideline" : ""}
                  </option>
                );
              })}
            </select>
          )}
          {view === "treatment" && (
            <p className="text-[12px] text-ink-faint">
              In order: ⭐ the guideline&apos;s first choices, then FDA-approved drugs (approved for at least one use, not necessarily this one), then the rest; in each, the most recently tested first. Years are when the trials
              started.
            </p>
          )}
          {view === "treatment" && theDrug && <DrugCard label={theDrug} area={area} areaName={info?.name ?? area} fda={fda} />}
          {view === "treatment" && theDrug && (measures.groups.length > 0 || measures.other.length > 0) && (
            <div className="space-y-3">
              <div>
                <div className="text-[15px] text-ink">📏 Main results: measurements</div>
                <p className="text-[12px] text-ink-faint">
                  Main outcomes that measure something (blood sugar, blood pressure, a symptom score) rather than count people. Each row is a trial: where the {comparedName} group ended up (○) and where the treatment group did
                  (●), usually as a change from the start. The {against === "active" ? "other treatment's" : "placebo"} group often changes too (the placebo effect, the care everyone in a trial gets, and people enrolled at a bad
                  moment drifting back, called regression to the mean), so it&apos;s the gap between them that&apos;s the treatment&apos;s doing. On the right, that gap and its 95% interval: the trial&apos;s own analysis
                  where it posted one, else worked out here from the groups&apos; standard errors. Newest trials first; tap one for its record.
                </p>
              </div>
              {measures.groups.map((g) => (
                <div key={g.key} className="space-y-1">
                  <div className="text-[14px] text-ink">
                    {g.family.name}
                    {g.change ? ", change from the start" : ", at the end"}
                    {g.median ? " (medians)" : ""}{" "}
                    <span className="text-ink-faint">
                      ({g.family.unit}
                      {g.family.better ? `; ${g.family.better} is better` : ""})
                    </span>
                  </div>
                  <p className="text-[12px] text-ink-faint">{cap(g.family.about)}.</p>
                  <MeasureChart
                    rows={all ? g.rows : g.rows.slice(0, SHOWN)}
                    unit={g.family.unit}
                    change={g.change}
                    better={g.family.better}
                    compared={comparedName}
                    pooled={g.pooled}
                    picked={picked}
                    onPick={(k) => setPicked(picked === k ? null : k)}
                  />
                  {g.rows.length > SHOWN && !all && (
                    <button type="button" className="text-[13px] text-ink-dim underline decoration-dotted" onClick={() => setAll(true)}>
                      Show all {g.rows.length.toLocaleString()} (showing the newest {SHOWN})
                    </button>
                  )}
                  {pickedMeasure && g.rows.some((r) => r.key === pickedMeasure.key) && <MeasureDetail row={pickedMeasure} family={g.family} />}
                </div>
              ))}
              {measures.other.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[14px] text-ink">
                    {measures.groups.length ? "Other measurements" : "Measurements"} <span className="text-ink-faint">(each trial&apos;s own measure, on its own scale)</span>
                  </div>
                  <MeasureChart
                    own
                    rows={all ? measures.other : measures.other.slice(0, 10)}
                    unit=""
                    change={false}
                    compared={comparedName}
                    picked={picked}
                    onPick={(k) => setPicked(picked === k ? null : k)}
                  />
                  {measures.other.length > 10 && !all && (
                    <button type="button" className="text-[13px] text-ink-dim underline decoration-dotted" onClick={() => setAll(true)}>
                      Show all {measures.other.length.toLocaleString()} (showing the newest 10)
                    </button>
                  )}
                  {pickedMeasure && measures.other.some((r) => r.key === pickedMeasure.key) && <MeasureDetail row={pickedMeasure} />}
                </div>
              )}
            </div>
          )}
          {plots
            .filter((p) => !("hideEmpty" in p && p.hideEmpty && !p.rows.length))
            .map((p) => (
            <div key={p.title} className="space-y-1">
              <div className="text-[15px] text-ink">{p.title}</div>
              <p className="text-[12px] text-ink-faint">{p.note}</p>
              {p.rows.length ? (
                <ForestPlot
                  rows={p.rows}
                  summary={p.summary}
                  measure={p.measure}
                  left={"left" in p && p.left ? p.left : view === "treatment" && against === "active" ? "Fewer on this one" : "Fewer on treatment"}
                  right={"right" in p && p.right ? p.right : view === "treatment" && against === "active" ? "More on this one" : "More on treatment"}
                  picked={picked}
                  onPick={(k) => setPicked(picked === k ? null : k)}
                />
              ) : (
                <p className="text-[14px] text-ink-faint">{`No randomised trials with this against ${against === "active" && view === "treatment" ? "another treatment" : "a placebo or no treatment"}.`}</p>
              )}
              {p.total > p.rows.length && (
                <button type="button" className="text-[13px] text-ink-dim underline decoration-dotted" onClick={() => setAll(true)}>
                  Show all {p.total.toLocaleString()} (showing the first {p.rows.length})
                </button>
              )}
              {pickedRow && p.rows.some((r) => r.key === pickedRow.key) && <TrialDetail row={pickedRow} />}
            </div>
          ))}
          <details className="text-[14px] text-ink-dim">
            <summary className="cursor-pointer text-ink">How to read these charts</summary>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>
                <b>📏 Measurements</b> (blood sugar, blood pressure, a score): each row is a trial, ○ where the comparison group ended up and ● where the treatment group did, on the measure&apos;s own scale. The gap is the
                treatment&apos;s effect; on the right, that difference with its 95% interval. For a difference, no difference is <b>0</b>; the ◆ under them pools the trials&apos; differences (only trials against a placebo or
                nothing, measured the same way).
              </li>
              <li><b>Forest plots</b> (people counted): each row is a trial. The square is its estimate; the line through it is the 95% confidence interval, the range the true value probably lies in. Bigger squares count for more.</li>
              <li>
                The <b>odds ratio</b> compares the odds of having the outcome on the treatment with the odds on placebo. 1 means no difference; 0.5 means half the odds; 2, double. When few people have the outcome it&apos;s close to
                the risk ratio (how many times as likely).
              </li>
              <li>
                A line that crosses 1 means the trial&apos;s results fit with no difference, and also with some benefit or some harm: it couldn&apos;t tell. That isn&apos;t the same as showing there&apos;s no difference (absence
                of evidence isn&apos;t evidence of absence). An odds ratio of 0 would be something else: nobody on the treatment had it.
              </li>
              <li>
                The ◆ diamond pools the trials: its middle is the combined estimate, its width the interval. Deaths and serious side effects are pooled by Mantel–Haenszel, which handles groups where nobody had it
                without adding ½ to them; measurements by random effects (REML, with the Hartung–Knapp interval), which lets the true effect differ from trial to trial, and a thin line for where a new trial would
                probably fall. Placebo and no-treatment comparisons are pooled apart. I² is how much of the spread between trials is real difference rather than chance (0% none, over 50% a lot). Every pooled number is
                worked out here, and exploratory: not a systematic review.
              </li>
              <li>Whether fewer is better depends on the outcome: fewer deaths or side effects is good; fewer people getting better is not.</li>
              <li>
                <b>Why a drug can be FDA-approved when its trials&apos; lines cross 1:</b>
                <ul className="mt-1 list-[circle] space-y-1 pl-5">
                  <li>
                    The FDA judges the pivotal trials&apos; main, pre-named outcome: usually two adequate, well-controlled trials, or one plus confirming evidence. That outcome is often a measurement (HbA1c, blood
                    pressure, a symptom score, tumour size), which these plots can&apos;t show: they only show outcomes that count people.
                  </li>
                  <li>
                    Deaths and serious side effects are safety outcomes. Trials are sized to show the drug works, not to find small differences in rare events, so these lines are wide and nearly always cross 1. There, crossing
                    1 is the hoped-for result: no clear sign of harm. The FDA also weighs every side effect in every trial, not just these.
                  </li>
                  <li>
                    Most trials here came after approval: new uses, other groups of people, other doses, longer follow-up, or head-to-head comparisons. A miss for a new use doesn&apos;t undo the original approval.
                  </li>
                  <li>Some trials are built to show a drug is no worse than another (non-inferiority): there, crossing 1 within a set margin is the goal.</li>
                  <li>Small trials each crossing 1 can together rule it out: look at the ◆ diamond, which pools them.</li>
                  <li>
                    Accelerated approval can rest on a surrogate (a lab value or scan) before the outcomes that matter are known; later trials must confirm it, and approvals are withdrawn when they don&apos;t.
                  </li>
                </ul>
              </li>
              <li>
                <SheetLinks ids={["healthratios", "healthmeta", "healthuncertainty", "healthmeasures", "healthtrials", "healthevidence"]} label="More on each, on a study sheet:" />
              </li>
            </ul>
          </details>
        </>
      )}
    </div>
  );
}

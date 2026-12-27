"use client";

import { Axis, EvidenceRows, FOREST, Interval, Waiting, pos, useData } from "./bits";
import { DESIGNS, OUTCOMES, loadEvidence, lower, rowName, type Row } from "@/lib/health/nutrition";

/** One question each, asked by different kinds of study: [title, the results to set side by side, what it shows]. */
const QUESTIONS: [string, [string, string][], string][] = [
  ["Fish, fish oil and the heart", [["fish", "chd"], ["omega3", "chd"], ["omega3", "cvd"]], "Close for heart disease. For cardiovascular disease as a whole, the oil did little or nothing."],
  ["Saturated fat and the heart", [["satfat", "chd"], ["satfat", "cvd"], ["satfat", "death"], ["satfat", "ldl"], ["lowfat", "chd"]], "Cohorts asked what more of it does, and trials what less does. The trials found more: cutting it lowered cardiovascular events, but not clearly deaths."],
  ["Fibre and the bowel", [["fibre", "crc"], ["fibre", "adenoma"]], "The trial counted polyps coming back within four years, not cancer, so it doesn't settle the question."],
  ["Alcohol, heart attack and stroke", [["alcohol", "mi"], ["alcohol", "chd"], ["alcohol", "stroke"], ["alcohol", "af"]], "Cohorts show less heart attack in people who drink more. When genes stand in for drinking that goes, and heart disease leans the other way. The harm for stroke stays."],
  ["Coffee and diabetes", [["coffee", "t2d"], ["decaf", "t2d"]], "People born to drink more coffee don't get less diabetes."],
  ["Diet drinks: diabetes, death and weight", [["asb", "t2d"], ["asb", "death"], ["asb", "weight"]], "More disease in cohorts, a little weight lost in trials. People often switch to diet drinks because they're already gaining weight."],
  ["Mediterranean diet and cardiovascular disease", [["med", "cvd"], ["med", "death"]], "They agree on cardiovascular disease, which is rare for a whole diet. Deaths are less clear: the main trial, PREDIMED, saw no difference, and a pooling of trials, some with exercise or drugs added, saw fewer (under Whole diets)."],
  ["Salt and cardiovascular disease", [["sodium", "cvd"], ["salt", "htn"], ["sodium", "sbp"], ["salt", "sbp"]], "More salt, more disease in cohorts that measured it in urine; less salt, lower blood pressure in the trials. They agree, on opposite sides of 1. The one large salt-substitute trial that counted strokes and deaths was in China, so it isn't here."],
  ["MIND diet and the brain", [["mind", "dementia"], ["mind", "cognition"]], "A lower risk of dementia in cohorts, and no benefit for memory in a three-year trial."],
  ["Vitamin C and the heart", [["vitc", "chd"]], "The clearest warning here: people with more vitamin C have less heart disease, but giving vitamin C does nothing, and neither do genes that raise it."],
  ["Vitamin D and fractures", [["vitd", "fracture"]], "Lower fractures with more vitamin D in the blood; nothing when people are given it."],
];
const ORDER: Record<Row["design"], number> = { cohorts: 0, genetic: 1, trials: 2, trial: 3 };

/** D. Do trials and genes agree with cohorts? */
export function TrialsCheck() {
  const ev = useData(loadEvidence);
  if (!ev) return <Waiting data={ev} />;
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-ink-dim">
        The same question asked by different kinds of study. {DESIGNS.cohorts.icon} Cohorts watch what people choose to eat; {DESIGNS.trials.icon} trials decide it by chance; {DESIGNS.genetic.icon} genetic studies use genes that make people eat more or less of
        something, which are handed out by chance at birth. Amounts differ within a group, so compare the direction and not the size. Tap a row for the study.
      </p>
      {QUESTIONS.map(([title, pairs, says]) => {
        const rows = pairs.flatMap(([e, o]) => ev.rows.filter((r) => r.exp === e && r.out === o && !r.swap && !(r.alternate && r.design === "cohorts"))).sort((a, b) => ORDER[a.design] - ORDER[b.design]);
        return (
          <section key={title} className="space-y-1">
            <h4 className="text-[16px] text-ink">{title}</h4>
            <p className="text-[14px] text-ink-dim">{says}</p>
            <EvidenceRows ev={ev} rows={rows} label={(r) => `${DESIGNS[r.design].label}: ${lower(rowName(r))} and ${lower(OUTCOMES[r.out])}`} />
          </section>
        );
      })}
      <Axis />

      <section className="space-y-1">
        <h4 className="text-[16px] text-ink">How far apart trials and cohorts are, over 71 matched pairs</h4>
        <TrialsVsCohorts />
      </section>
    </div>
  );
}

/** The ratio of the trials' risk ratio to the cohorts', by what was compared (Schwingshackl 2021, BMJ). */
export function TrialsVsCohorts() {
  const ev = useData(loadEvidence);
  if (!ev) return <Waiting data={ev} />;
  const [a, b] = [0.6, 1.8];
  return (
    <div className="space-y-1">
      <p className="text-[14px] text-ink-dim">
        Each row is the trials&apos; risk ratio divided by the cohorts&apos;: 1 means they agree. The dashed line is where the next pair would probably fall. When both compared people&apos;s intake they agreed well. They part most when a pill in a trial is set against a
        blood level in a cohort.
      </p>
      {ev.trialsVsCohorts.rows.map((r) => (
        <div key={r.label} className={`${FOREST} items-center px-1 text-[14px]`} title={`95% prediction interval ${r.pi[0]} to ${r.pi[1]}`}>
          <span className="col-span-2 min-w-0 sm:col-span-1">
            <span className="block text-ink">{r.label}</span>
            {r.sub && <span className="block text-[12px] text-ink-faint">{r.sub}</span>}
          </span>
          <Interval lo={Number(r.lo)} hi={Number(r.hi)} est={Number(r.v)} a={a} b={b} design="trials" pi={r.pi} coloured={false} />
          <span className="text-right tabular-nums text-ink">
            {r.v} <span className="block text-[12px] text-ink-dim">{r.lo} to {r.hi}</span>
          </span>
        </div>
      ))}
      <div className={`${FOREST} px-1 text-[11px] text-ink-faint`} aria-hidden="true">
        <span className="hidden sm:block" />
        <span className="relative block h-5 border-t border-ink-faint">
          {[0.6, 0.8, 1, 1.25, 1.8].map((t) => (
            <span key={t} className="absolute top-0.5 -translate-x-1/2" style={{ left: `${pos(t, a, b)}%` }}>
              {t}
            </span>
          ))}
        </span>
      </div>
      <p className="text-[13px] text-ink-faint">
        Schwingshackl 2021, BMJ, Table 1.{" "}
        <a href="https://pubmed.ncbi.nlm.nih.gov/34526355/" target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
          PubMed
        </a>
      </p>
    </div>
  );
}

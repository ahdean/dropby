"use client";

import { Axis, EvidenceRows, Waiting, useData } from "./bits";
import { DESIGNS, EXPOSURES, OUTCOMES, loadEvidence, lower, type Row } from "@/lib/health/nutrition";

const PILLS: [string, string][] = [
  ["omega3", "The most tested. Little or no effect on cardiovascular events overall; perhaps slightly fewer from heart disease."],
  ["vitd", "People with more vitamin D in their blood break fewer bones, but giving it to them didn't prevent fractures."],
  ["vitc", "Less heart disease in people who eat more of it, and none of that when it's given as a pill or raised by genes."],
  ["vite", "Slightly more prostate cancer in the men who took it."],
  ["betacarotene", "More lung cancer in smokers and asbestos workers who took it (with vitamin A). The trial was stopped early."],
  ["multivit", "No clear effect on cancer."],
  ["cocoa", "Fewer cardiovascular events, but the interval includes no difference."],
];
const ORDER: Record<Row["design"], number> = { trials: 0, trial: 1, genetic: 2, cohorts: 3 };

/** Supplements: mostly trials, and mostly nothing. */
export function Supplements() {
  const ev = useData(loadEvidence);
  if (!ev) return <Waiting data={ev} />;
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-ink-dim">
        Pills are easy to test: a dummy pill looks the same, and the dose is known. So this is where the best trials are, and most of them found little. Vitamins C and D both looked good in cohorts first, which is a reason to be careful with links between foods and disease.
      </p>
      {PILLS.map(([e, says]) => (
        <section key={e} className="space-y-1">
          <h4 className="text-[16px] text-ink">{EXPOSURES[e]}</h4>
          <p className="text-[14px] text-ink-dim">{says}</p>
          <EvidenceRows ev={ev} rows={ev.rows.filter((r) => r.exp === e && !r.swap).sort((a, b) => ORDER[a.design] - ORDER[b.design])} label={(r) => `${DESIGNS[r.design].label}: ${lower(OUTCOMES[r.out])}`} />
        </section>
      ))}
      <Axis />
    </div>
  );
}

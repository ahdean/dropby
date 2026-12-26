"use client";

import { EvidenceRows, EvidenceTable, ShareBar, TableKey, Waiting, useData } from "./bits";
import { EXPOSURES, FOODS, OUTCOMES, lead, loadEvidence, lower, rowName } from "@/lib/health/nutrition";

const DIETS = ["med", "hei", "dash", "plant", "plantgood", "veggie", "vegan", "eatlancet", "nordic", "mind", "lowcarb", "lowgi", "upf"];
const COLS = ["death", "cvd", "chd", "stroke", "cancer", "crc", "t2d", "dementia"].map((key) => ({ key, label: OUTCOMES[key] }));

/** E. Whole diets side by side: cohorts, then trials with disease outcomes, then trials on weight, cholesterol and blood pressure. */
export function Diets({ onFood }: { onFood: (id: string) => void }) {
  const ev = useData(loadEvidence);
  if (!ev) return <Waiting data={ev} />;
  const groups = [{ rows: DIETS.map((d) => ({ key: d, label: EXPOSURES[d], food: FOODS.find((f) => f.exps.includes(d))?.id })) }];
  const diets = [...DIETS, "lowfat", "fasting"];
  const trials = ev.rows.filter((r) => diets.includes(r.exp) && (r.design === "trial" || r.design === "trials"));
  const most = Math.max(...ev.dietTrialsNetwork.diets.flatMap((d) => d.r.map((x) => x[1])));
  return (
    <div className="space-y-3">
      <p className="text-[14px] text-ink-dim">
        🔭 In cohorts, people are scored on how closely they already eat to a diet, and the closest are usually compared with the least close (H/L). The scores share most of their foods, so these rows aren&apos;t separate discoveries.
      </p>
      <TableKey />
      <EvidenceTable ev={ev} groups={groups} cols={COLS} get={(e, o) => lead(ev.rows, e, o)} onFood={onFood} />

      <div className="space-y-2">
        <h4 className="text-[16px] text-ink">🧪 In trials: how many fewer people fell ill</h4>
        <p className="text-[14px] text-ink-dim">Fewer people per 1,000 over five years, against little or no advice, among people at intermediate risk of heart disease.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {ev.dietTrialsNetwork.diets.map((d) => (
            <div key={d.name} className="space-y-1 border-2 border-black bg-panel p-2">
              <div className="text-[15px] text-ink">{d.name} diet</div>
              {d.r.map(([out, fewer, ratio]) => (
                <div key={out}>
                  <ShareBar label={out} value={fewer} max={most} text={`${fewer} fewer`} colour="var(--color-free)" />
                  <div className="text-[12px] text-ink-faint">{ratio}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className="text-[13px] text-ink-faint">
          Karam 2023, BMJ: 40 trials, 35,548 people; moderate certainty. Five other named diets (very low fat, modified fat, low fat with low sodium, Ornish and Pritikin) generally had little or no benefit. Some programmes added exercise, support or drugs, so not all of this is the food.{" "}
          <a href="https://pubmed.ncbi.nlm.nih.gov/36990505/" target="_blank" rel="noopener noreferrer" className="underline decoration-dotted">
            PubMed
          </a>
        </p>
      </div>

      <div className="space-y-1">
        <h4 className="text-[16px] text-ink">🧪 Each trial, and pooled trials</h4>
        <EvidenceRows ev={ev} rows={trials.filter((r) => r.m !== "MD")} label={(r) => `${rowName(r)}: ${lower(OUTCOMES[r.out])}`} />
        <h4 className="pt-2 text-[16px] text-ink">Weight, blood pressure and cholesterol</h4>
        <EvidenceRows ev={ev} rows={trials.filter((r) => r.m === "MD")} label={(r) => `${rowName(r)}: ${lower(OUTCOMES[r.out])}`} />
      </div>
    </div>
  );
}

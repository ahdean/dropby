"use client";

import { useMemo, useState } from "react";
import { Axis, Choice, Cite, EvidenceRows, Waiting, useData } from "./bits";
import { EXPOSURES, OUTCOMES, loadEvidence } from "@/lib/health/nutrition";

/** How each system for rating certainty works, and what it said of red meat and type 2 diabetes. */
const SYSTEMS: { name: string; how: string; said: string; id: number; cite: string }[] = [
  { name: "NutriGrade", how: "Points out of 10, made for nutrition: cohorts can reach “high” if they're large, consistent and show a dose response.", said: "High", id: 28397016, cite: "Schwingshackl 2017" },
  { name: "Burden of Proof", how: "Asks how small the effect could be after allowing for bias and for studies that disagree. One to five stars.", said: "2 of 5 stars (weak)", id: 36216940, cite: "Lescinsky 2022" },
  { name: "GRADE, as NutriRECS used it", how: "Cohorts start at “low” because no one was assigned a diet, and rarely move up.", said: "Low", id: 31569213, cite: "Zeraatkar 2019" },
];

/** H. The same food, different answers: other reviews of one question, one data set analysed 1,208 ways, and rating systems that disagree. */
export function Disagreements() {
  const ev = useData(loadEvidence);
  const [exp, setExp] = useState("redmeat");
  const pairs = useMemo(() => {
    if (!ev) return [];
    const by = new Map<string, typeof ev.rows>();
    for (const r of ev.rows) if (r.m !== "MD" && r.design === "cohorts" && !r.swap && !r.biomarker) by.set(`${r.exp}|${r.out}`, [...(by.get(`${r.exp}|${r.out}`) ?? []), r]);
    return [...by.values()].filter((l) => new Set(l.map((r) => r.pmid)).size > 1);
  }, [ev]);
  if (!ev) return <Waiting data={ev} />;
  const exps = [...new Set(pairs.map((l) => l[0].exp))].sort((a, b) => (a === "redmeat" ? -1 : b === "redmeat" ? 1 : EXPOSURES[a].localeCompare(EXPOSURES[b])));
  const seg = "flex h-7 items-center justify-center overflow-hidden whitespace-nowrap text-[13px]";
  return (
    <div className="space-y-4">
      <section className="space-y-2">
        <h4 className="text-[16px] text-ink">Reviews of the same question</h4>
        <p className="text-[14px] text-ink-dim">Reviews pool many of the same cohorts and still differ, because they choose different studies, amounts and methods. We never average them.</p>
        <Choice options={exps.map((e) => [e, EXPOSURES[e]] as const)} value={exp} onChange={setExp} label="Food" />
        {pairs
          .filter((l) => l[0].exp === exp)
          .map((l) => (
            <div key={l[0].out}>
              <h5 className="text-[15px] text-ink">{OUTCOMES[l[0].out]}</h5>
              <EvidenceRows ev={ev} rows={[...l].sort((a, b) => Number(b.year) - Number(a.year))} label={(r) => `${r.author} ${r.year}`} named />
            </div>
          ))}
        <Axis />
      </section>

      <section className="space-y-2">
        <h4 className="text-[16px] text-ink">One survey, 1,208 ways to analyse it</h4>
        <p className="text-[14px] text-ink-dim">
          Researchers took one US survey (10,661 people) and ran every reasonable analysis of red meat and death: which habits to adjust for, how to group the meat, which model to use. The hazard ratios ran both ways, with a middle one of 0.94 (half of them between 0.83
          and 1.05). <Cite id={38354868}>Wang 2024</Cite>
        </p>
        <div className="flex border-2 border-black text-ink" role="img" aria-label="773 analyses found a hazard ratio below 1, 435 found 1 or more">
          <div className={seg} style={{ width: "64%", background: "color-mix(in srgb, var(--color-free) 24%, var(--color-panel))" }}>
            773 below 1
          </div>
          <div className={`${seg} border-l-2 border-black`} style={{ width: "36%", background: "color-mix(in srgb, var(--color-danger) 24%, var(--color-panel))" }}>
            435 at 1 or above
          </div>
        </div>
        <p className="text-[14px] text-ink-dim">Only 48 were statistically significant: 40 said red meat lowers deaths and 8 said it raises them. A paper that shows one analysis shows one of these.</p>
      </section>

      <section className="space-y-2">
        <h4 className="text-[16px] text-ink">Three rating systems, one link: red meat and type 2 diabetes</h4>
        <div className="grid gap-2 sm:grid-cols-3">
          {SYSTEMS.map((s) => (
            <div key={s.name} className="border-2 border-black bg-panel p-2">
              <div className="text-[13px] text-ink-faint">{s.name}</div>
              <div className="text-[17px] text-ink">{s.said}</div>
              <p className="text-[13px] text-ink-dim">
                {s.how} <Cite id={s.id}>{s.cite}</Cite>
              </p>
            </div>
          ))}
        </div>
        <p className="text-[14px] text-ink-dim">They read mostly the same cohorts. The difference is how much each system trusts a study in which nobody was assigned a diet.</p>
      </section>
    </div>
  );
}

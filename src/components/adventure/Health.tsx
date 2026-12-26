"use client";

import { BurdenChart } from "./health/BurdenChart";
import { HeroHealth } from "./health/HeroHealth";
import { Nutrition } from "./health/nutrition/Nutrition";
import { SheetLinks } from "./health/SheetLinks";
import { TrialsExplorer } from "./health/TrialsExplorer";

/**
 * Health: the hero's body, the risks that come with who they are and what
 * they do, and the evidence behind every number. Being built: so far it
 * says how the evidence is labelled, so the two kinds (randomised trials and
 * observational studies) are never mixed up, then the hero's made-up health
 * and their risks (HeroHealth, observational), what is known about food and
 * disease (Nutrition, every kind of study) and the clinical trials' results
 * (TrialsExplorer, randomised).
 */
export function Health({ storageKey = "solo" }: { storageKey?: string }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[20px] text-ink">🩺 Health</h2>
        <p className="text-[16px] text-ink-dim">Your hero&apos;s body, the risks that come with who they are and what they do, and the evidence behind each number. It&apos;s being built: your hero&apos;s risks and healthy years, food and disease, the burden of disease and the clinical trials are here so far.</p>
      </div>

      <div className="space-y-2">
        <h3 className="text-[17px] text-ink">Where the numbers come from</h3>
        <p className="text-[14px] text-ink-dim">Four kinds of source, each labelled where it&apos;s used, and never mixed up:</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="border-2 border-black bg-panel p-3">
            <div className="text-[16px] text-ink">🧪 Trial (randomised)</div>
            <p className="text-[15px] text-ink-dim">
              People were put into a treatment group or not by chance, so a difference between the groups was caused by the treatment. The best evidence for &ldquo;what does doing this change?&rdquo;. From trials&apos; posted results on
              ClinicalTrials.gov.
            </p>
          </div>
          <div className="border-2 border-black bg-panel p-3">
            <div className="text-[16px] text-ink">🔭 Observational</div>
            <p className="text-[15px] text-ink-dim">
              People were watched, not assigned: smokers and non-smokers, carriers of a gene and not. It shows who falls ill more often, but the groups differ in other ways too, which can bias it. It&apos;s the only evidence for
              risks no one can be assigned, like genes, age or smoking. Every relative risk for your hero is from the largest pooled studies of this kind, each named and linked.
            </p>
          </div>
          <div className="border-2 border-black bg-panel p-3">
            <div className="text-[16px] text-ink">📋 Records and surveys</div>
            <p className="text-[15px] text-ink-dim">
              Counts, not studies: every US death certificate (CDC WONDER, NCHS), every new cancer (U.S. Cancer Statistics), and national surveys of how people live and what they have (BRFSS, NHANES, NHIS, NSDUH). They give the
              average person&apos;s rates and how common each habit is across the country.
            </p>
          </div>
          <div className="border-2 border-black bg-panel p-3">
            <div className="text-[16px] text-ink">🧮 Models and guidelines</div>
            <p className="text-[15px] text-ink-dim">
              WHO&apos;s burden of disease estimates (built from many sources by a model), this tab&apos;s own sums putting the pieces together (each method shown), the FDA&apos;s approvals (openFDA), and clinical guidelines&apos;
              standard of care (expert panels weighing all of the above).
            </p>
          </div>
        </div>
        <SheetLinks label="📚 The methods behind every number, a study sheet each:" />
      </div>

      <HeroHealth storageKey={storageKey} />

      <Nutrition storageKey={storageKey} />

      <BurdenChart />

      <TrialsExplorer />

      <div className="space-y-1">
        <h3 className="text-[17px] text-ink">Coming</h3>
        <ul className="list-disc space-y-1 pl-5 text-[15px] text-ink-dim">
          <li>Finer places (county air and death rates) and more of a job&apos;s hazards (dusts and chemicals that cause cancer, night shifts), and more genes and conditions (Lynch syndrome, BRCA in men, past heart attacks).</li>
          <li>Getting high blood pressure and high cholesterol over the years too, air pollution&apos;s effects on lung cancer and COPD. Each state&apos;s burden of disease and risk factors are built but hidden until their methods are checked.</li>
        </ul>
      </div>

      <p className="text-[12px] text-ink-faint">For learning about health and disease risk, not medical advice.</p>
    </div>
  );
}

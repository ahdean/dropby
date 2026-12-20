"use client";

import { TrialsExplorer } from "./health/TrialsExplorer";

/**
 * Health: the hero's body, the risks that come with who they are and what
 * they do, and the evidence behind every number. Being built: so far it
 * says how the evidence is labelled, so the two kinds (randomised trials and
 * observational studies) are never mixed up, and shows the clinical trials'
 * results (TrialsExplorer); the hero's own risks come next.
 */
export function Health() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[20px] text-ink">🩺 Health</h2>
        <p className="text-[16px] text-ink-dim">Your hero&apos;s body, the risks that come with who they are and what they do, and the evidence behind each number. It&apos;s being built: the clinical trials are here first.</p>
      </div>

      <div className="space-y-2">
        <h3 className="text-[17px] text-ink">Two kinds of evidence, always labelled</h3>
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
              risks no one can be assigned, like genes, age or smoking.
            </p>
          </div>
        </div>
      </div>

      <TrialsExplorer />

      <div className="space-y-1">
        <h3 className="text-[17px] text-ink">Coming</h3>
        <ul className="list-disc space-y-1 pl-5 text-[15px] text-ink-dim">
          <li>Your hero&apos;s body, and their risks by age, sex, weight, family history, genes, where they live and what they do: the chance of each illness per year and over a lifetime, and how much higher or lower than an average person&apos;s.</li>
          <li>Burden of disease: the healthy years each illness and each habit takes away (DALYs), with the epidemiology explained a tap away.</li>
        </ul>
      </div>

      <p className="text-[12px] text-ink-faint">For learning about health and disease risk, not medical advice.</p>
    </div>
  );
}

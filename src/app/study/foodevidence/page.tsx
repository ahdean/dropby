import type { Metadata } from "next";
import { WhyHard } from "@/components/adventure/health/nutrition/WhyHard";

/** Why it's so hard to know what one food does, open to anyone; the Health tab shows the same page among its food views. */

export const metadata: Metadata = {
  title: "Why food evidence is hard",
  description: "Confounding, measuring what people eat, trials against cohorts, and why the right amount of a food is so hard to know, with real numbers and demos.",
};

export default function FoodEvidencePage() {
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-4 py-6">
      <a href="/adventure" className="text-[14px] text-ink-dim underline decoration-dotted">
        ← Health
      </a>
      <h1 className="text-[26px] leading-tight text-ink">🤔 Why food evidence is hard</h1>
      <WhyHard />
      <p className="text-[13px] text-ink-faint">For learning about evidence, not medical advice.</p>
    </main>
  );
}

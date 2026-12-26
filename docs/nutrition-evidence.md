# Nutrition evidence: search, selection and limits

The record behind the planned nutrition section of the Health tab. Nothing here is in the app yet: the user is choosing how to show it.

- `nutrition-evidence.json`: 224 effect sizes from 92 papers, exactly as printed, each with the paper's own words.
- `nutrition-searches.json`: every PubMed search, word for word, with its count.
- `scripts/nutrition-check.py`: re-reads all 92 papers from PubMed and PubMed Central and checks every number against them (last run 2026-12-26: 224 checked, 0 problems).

## Question

In generally healthy adults, how do diets, foods, drinks and nutrients relate to dying, cardiovascular disease, type 2 diabetes, cancers, high blood pressure, weight, dementia and fractures?

## Search (2026-12-26)

PubMed, in English, 2005 to 2026 for reviews (trials and genetic studies from any year).

| Search | Records |
|---|---|
| Reviews and meta-analyses: 41 searches, one for each diet, food, drink and nutrient | 5,836 (5,121 different papers) |
| Randomised trials with hard outcomes, main journals | 1,047 |
| Feeding trials | 162 |
| Meta-analyses of trials | 473 |
| Mendelian randomisation | 464 |
| Methods (measurement error, certainty grading, trials against cohorts) | 866 |
| By name: landmark trials, umbrella reviews, Burden of Proof | 455, and 82 by PubMed number |

## Selection

Records were ranked by design, size, date and citations; the leading ones for each question were read. One lead review for each food and outcome, in this order of preference:

1. a dose–response meta-analysis of prospective cohorts, for a stated serving;
2. from one team and method where possible, so foods can be compared (the Schwingshackl, Bechthold and Schlesinger series);
3. highest against lowest intake only where no per-serving figure was found (marked).

Other reviews of the same question are kept beside it (`alternate`), never averaged with it. Trials and genetic studies are kept as their own rows.

## Limits

- **One reader.** No second person screened or extracted, and risk of bias wasn't assessed study by study. This is a rapid review of reviews, not a PRISMA systematic review.
- **Mostly abstracts** (200 of 224 numbers). Null results are often left out of abstracts, so the set leans towards findings. Where no number could be checked, the cell is left blank and not filled in.
- **Servings differ between foods**, and "highest against lowest" differs between studies.
- **Adjustment for energy and BMI isn't harmonised** between reviews.
- **Overlap.** The reviews share cohorts, and the diet scores share foods: rows aren't independent.
- **Certainty is the authors' own** (NutriGrade, GRADE or Burden of Proof stars). The systems disagree: red meat and type 2 diabetes is high on NutriGrade, 2 of 5 stars on Burden of Proof and low on NutriRECS's GRADE.

## Worked out here, not reported

- The count "68 of the map's 77 estimates lie between 0.85 and 1.18".
- The hero example (a man of 50): the risk engine's own ten-year risks (`src/lib/health/risk.ts`).

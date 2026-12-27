# Food evidence: search, selection and limits

The record behind **Food and disease** in the Health tab (`src/components/adventure/health/nutrition/`, `src/lib/health/nutrition.ts`) and the public page `/study/foodevidence`.

| File | What it holds | Made or checked by |
|---|---|---|
| `public/health/nutrition/evidence.json.gz` | 262 effect sizes from 115 papers, exactly as printed, with each paper's words, who was studied, how, and what could bias it; 13 dose curves; trials against cohorts; diet trials pooled | `scripts/nutrition/check.py` re-reads every paper from PubMed and PubMed Central (last run 2026-12-27: 262 numbers and 7 curves, 0 problems; the other 6 curves come from tables in the full text and were compared with them by hand) |
| `public/health/nutrition/foods/` | The deep dives: every review, cohort, trial and genetic study found for each of 33 foods and diets (11,873 different papers), and 111 disease results of 79 randomised trials | `scripts/nutrition/dive.py`; the trials' results are picked by hand in `scripts/nutrition/trial_results.py`, and it stops if one isn't in the abstract word for word |
| `public/health/nutrition/nhanes.json.gz` | What US adults who eat a food are like, and how well a day or two of recall measures a diet | `scripts/nutrition/surveys.py` |
| `docs/nutrition-searches.json` | Every PubMed search, word for word, with its count | |

## Question

In generally healthy adults, how do diets, foods, drinks and nutrients relate to dying, cardiovascular disease, type 2 diabetes, cancers, high blood pressure, weight, dementia and fractures?

## Search (2026-12-26; foods and trials again 2026-12-27)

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
| Deep dives: cohorts, trials and genetic studies, 1980 to 2026, for each of 33 foods and diets | 99 searches, counts in the file |

## Studies from China

Left out everywhere in the tab. A paper is from China if its first author works there (Hong Kong and Macau included; Taiwan isn't) or everyone it studied lives there (`scripts/nutrition/china.py`). Reviews and international trials that include some people in China stay, because their numbers can't be split. Where a review from China had been the lead, the next best one from elsewhere took its place; legumes and bowel cancer had none, and has a dash.

## The checked numbers (map, food label, swaps, diets, trials check)

Records were ranked by design, size, date and citations; the leading ones for each question were read. One lead review for each food and outcome, in this order of preference:

1. a dose–response meta-analysis of prospective cohorts, for a stated serving;
2. from one team and method where possible, so foods can be compared (the Schwingshackl, Bechthold and Schlesinger series);
3. highest against lowest intake only where no per-serving figure was found (marked H/L).

Other reviews of the same question are kept beside it, never averaged with it. Trials and genetic studies are kept as their own rows.

**Who, how and bias.** For each of the 115 papers: type of study, people, size and method, from the full text where it was free (58 papers) and otherwise from the abstract (57; the card says so). "Watch for" is our own judgement, from a fixed list of 20-odd problems (`PRONE` in `src/lib/health/nutrition.ts`), not a formal risk-of-bias tool.

## The deep dives

- **In:** papers whose title names the food and which are a review, a cohort study with a hard outcome, a randomised trial, or a Mendelian randomisation study.
- **Out, and counted on screen:** retracted papers; animals, pregnancy, infants, workers, drugs that share a food's name, plans for studies; trials under four weeks, or of unstated length, that don't count a disease; and studies from China.
- **Read by a program, not by a person** (`read.py` for effect sizes, `describe.py` for design and people), from abstracts only. Each result keeps the words it came from.
- **Accuracy:** 100 results picked at random were compared with their abstracts by hand: all 100 numbers and intervals matched, and 88 were fully right (food, disease, direction and contrast). Afterwards, 23 results about something other than the food (a gene variant, a clinical score) were taken out by rule. The accuracy is said on screen, and none of these numbers feeds the map, the label or your hero.
- **Reviews' study counts** above 250 aren't shown, because they're nearly always the number of search hits.
- **The dots (●)** are single cohort studies, of mixed amounts and contrasts. They're not pooled. Abstracts leave out null results, and the caption says so.
- **The triangles (▲)** are randomised trials that gave a ratio for a disease, a death or a new polyp: one main result for each disease, picked and checked by hand, not by the program. ▼ if the trial tested eating less; hollow if its people already had the disease or, for deaths, were already ill with heart disease or cancer. PubMed doesn't label every trial as one, so 11 were found among the cohorts and moved, and 16 were added by hand.

## Limits

- **One reader.** No second person screened or extracted. This is a rapid review of reviews, not a PRISMA systematic review.
- **Mostly abstracts.** Null results are often left out of abstracts, so the set leans towards findings. Where no number could be checked, the cell has a dash.
- **Servings differ between foods**, and "highest against lowest" differs between studies.
- **Adjustment for energy and BMI isn't harmonised** between reviews.
- **Overlap.** The reviews share cohorts, and the diet scores share foods: rows aren't independent.
- **Certainty is the authors' own** (NutriGrade, GRADE or Burden of Proof stars). The systems disagree: red meat and type 2 diabetes is high on NutriGrade, 2 of 5 stars on Burden of Proof and low on NutriRECS's GRADE.

## Worked out here, not reported

Listed in `docs/health-methods-log.md` (E-values, false links from smoking and exercise, days of recall, the simulated curves, shares from NHANES, the hero's chart).

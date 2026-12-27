# Health tab: methods, decisions and changes

The permanent record of how every number in the Health tab is made: the rules, the methods, every number worked out from reported ones, every made-up number or large assumption (with its fix), and every change to numbers or calculations, by date. Keep it up to date with each change (see `CLAUDE.md`).

## Rules

1. **Reported numbers are never changed.** Effect sizes, confidence intervals and any other measure a trial or paper reports are shown exactly as reported: the same value, interval, interval level (90%, 95%…), direction (which group minus which), unit and precision. Obvious calculations that extend them (a risk ratio from counts, a standard error from an interval, a pooled estimate) are fine. They are always marked as worked out here, and never shown in place of the reported number.
2. **Every derived number says so.** On screen: ≈ for counts worked out from a posted percentage, * for differences worked out from the groups' values, "as posted" or "worked out here" in each trial's detail. In data: provenance columns (see `docs/clinicaltrials-database.md`).
3. **State estimates built with this tab's own methods stay hidden** (`SHOW_STATE_ESTIMATES = false` in `src/lib/health/burden.ts`) until they've been checked and approved.
4. **This log is updated with every change** to methods, numbers or calculations.

## Sources, by kind of evidence

| Kind | Sources |
|---|---|
| 🧪 Randomised trials | ClinicalTrials.gov results (75,618 studies, retrieved 2026-12-20; 1,154 run only in China left out); He 2013 Cochrane review of salt-reduction trials |
| 🔭 Observational studies (relative risks) | Thun 2013 (smoking); Global BMI Mortality Collaboration 2016, PSC 2009 (weight); Lewington 2002 (blood pressure); PSC 2007 (cholesterol); ERFC 2010/2011 (diabetes); Arem 2015, Smith 2016 (exercise); Wood 2018, Hamajima 2002, Llamosas-Falcón 2023 (alcohol); Aune 2016/2017, Micha 2010, Chan 2011, Imamura 2015, Schwingshackl 2017, Li 2024 (food); Zhao 2023 (alcohol and dying of any cause); Lu 2014 (weight, through blood pressure); Larney 2020, Peacock 2021, Stockings 2019 (drugs); Chen and Hoek 2020, Alexeeff 2021 (air); Kuchenbaecker 2017, CGHFBC 2001, Butterworth 2006, Kiciński 2011, Lloyd-Jones 2004 (genes and family); Guh 2009, Willi 2007 (getting diabetes) |
| 📋 Records and surveys | CDC WONDER deaths 2019; U.S. Cancer Statistics; NCHS Leading Causes of Death by state 2015–2017 and Stats of the States 2019; BRFSS 2019; NHIS 2019 microdata (smoking); NHANES 2017–March 2020 microdata (BMI, blood pressure, cholesterol, exercise, drinking); NSDUH (via SAMHSA totals); NCI usual intakes (NHANES 2007–2010; published means and percentiles); CDC National Diabetes Statistics Report 2020; BLS fatal work injuries; EPA/CDC PM2.5 by county 2019; Census 2019 populations |
| 🧮 Models and guidelines | WHO Global Health Estimates 2019 (DALYs; built mostly from GBD); openFDA Drugs@FDA and drug labels; clinical guidelines (ACC/AHA, ADA, GOLD, NAEPP, VA/DoD, DHHS and others: `src/lib/health/care.ts`) |

## Methods

### Your hero's risks (`src/lib/health/risk.ts`)
- **Base rates:** the average US person's yearly rate of each outcome by age and sex (CDC WONDER deaths 2019; U.S. Cancer Statistics new cancers; CDC diabetes report for new diabetes).
- **Relative risks:** each factor's relative risk from its study, divided by its average over US adults of that age and sex ("centring"), so the average person comes out at 1.
- **Combining:** the centred relative risks are multiplied together, as if each acted on its own.
- **Not counting twice:**
  - Blood pressure, cholesterol, family history and processed meat affect dying of any cause only through the heart disease and stroke deaths they add.
  - Weight, exercise, smoking and food act on diabetes through getting it.
  - Salt acts through blood pressure (from trials).
- **Over time:** year by year to age 100, allowing for dying of something else first (competing risks), with 2019's rates held fixed. Life expectancy is from the same yearly death rates.
- **Getting diabetes:** a two-state model. Each year, people without diabetes get it at the CDC's rate times their relative risks; people with it die 1.8 times as often (ERFC 2011).
- **Job:** a job's fatal-injury rate over the average worker's (BLS), added to accidents at ages 18–70.

### Healthy years and burden (`src/lib/health/burden.ts`)
- **DALYs:** from WHO's Global Health Estimates, US 2019, by cause, age group and sex: years lost to dying early (YLL) plus years lived with illness (YLD).
- **Your hero's healthy years:** each year they're likely to be alive, less the years lived with disability per person at that age, with their relative risks applied.
- **What each habit costs:** healthy years with that one thing changed; for smokers, compared with quitting (former smoker), not never having smoked.
- **Burden by risk factor:** comparative risk assessment as GBD does it.
  - For each disease, age group and sex, the population attributable fraction is 1 minus the relative risk (against the average person) of someone at the healthiest level.
  - That fraction is multiplied by WHO's DALYs.
  - Alcohol and drug use disorders count wholly to alcohol and drugs.

### State estimates (hidden)
1. **State burden:** national YLL × the state's age-adjusted death-rate ratio; national YLD × the state's prevalence ratio (BRFSS).
2. **State burden by risk factor:** the same calculation with the state's own exposures (BRFSS shares turned into the model's distributions) and its own DALYs.
3. **Your hero's "Where they live":** the state's rate ÷ what its people's habits alone predict, kept between 1 and the state's ratio.

All three are explained, with a check against the data, on the "How your hero's risks are built" and "Burden of disease" study sheets.

### Clinical trials (`scripts/trials.py`, `src/lib/health/trials.ts`; database: `docs/clinicaltrials-database.md`)
- **What's shown:** each randomised (not crossover) trial's comparison of a treatment with placebo or no treatment, or with another treatment.
  - **Counted outcomes:** the trial's counts as posted. The odds ratio is worked out here, with Woolf's 95% interval (½ added to every cell only when one is 0).
  - **Measured outcomes:** each group's value as posted. The difference is the trial's own as posted (marked ⇄ if posted as comparison minus treatment; its level shown if not 95%), or worked out here from the groups' values and standard errors (*).
  - **Reported ratios:** exactly as posted, one plot per measure (hazard, odds, risk, rate ratio).
- **Pooling (worked out here; exploratory):** placebo and no-treatment comparisons are pooled separately.
  - Deaths and serious side effects: Mantel–Haenszel odds ratio without zero corrections (Robins–Breslow–Greenland interval), with a random-effects check.
  - Measurements: random effects.
  - Random effects: REML τ², Hartung–Knapp–Sidik–Jonkman interval (three trials or more; never narrower than the standard one), and a 95% prediction interval.
  - Tested against scipy and statsmodels.
- **Ordering:** guideline first choices, then FDA-approved drugs, then the rest; most recently tested first.

### Food and disease (`src/lib/health/nutrition.ts`; evidence: `docs/nutrition-evidence.md`)
- **Shown as reported:** every number on the map, food label, swaps, diets, supplements, trials check and disagreements, with its interval and level, and the paper's words. Colour only says which side of 1 the whole interval lies (an interval touching 1 is grey).
- **Studies from China are left out** (food evidence and clinical trials), at the user's request. See N8 for what counts as from China.
- **Never pooled by us:** where reviews differ, they're listed side by side. Swaps are the reviews' own substitution models.
- **Dose curves:** the reviews' own points, joined by straight lines.
- **Deep dives:** effect sizes and descriptions read from abstracts by a program, labelled so, with the accuracy of a hand check of 100. They feed nothing else in the tab. The randomised trials' disease results on each food's graph (▲, 111 results from 79 trials) are different: picked and read by hand, one main result for each disease, and checked word for word against the abstract (`scripts/nutrition/trial_results.py`), with each trial's people, length and place also read by hand.
- **Your hero's food chart:** the risk engine above, run again with one habit changed; nothing new is assumed. It says that it treats each link as cause.
- **NHANES numbers** (`scripts/nutrition/surveys.py`): US adults 20 and over with two reliable recalls in 2017–March 2020 (6,640 people), two-day dietary weights, standardised to the year 2000 population's ages and to equal numbers of women and men, with jackknife intervals. "Ate it" means on either of two days, so it isn't usual intake.

### FDA approval and standard of care
- **FDA approval:** Drugs@FDA through openFDA. Names are matched after dropping salts, esters and biologic suffixes. "FDA ✓" means approved for at least one use.
- **Standard of care:** what each condition's main guideline recommends for most adults (first choices and other recommended drugs, curated by drug class), linked to the guideline.

## Numbers worked out from reported ones

These are allowed (obvious calculations), and each is marked where shown:

| Worked out | From | Where |
|---|---|---|
| Odds ratios and their Woolf intervals | posted counts | deaths and serious side effects |
| Risk ratios and their Katz intervals | posted counts | counted main results |
| Risk ratios, risk differences, numbers needed to treat | posted counts | a trial's detail |
| Counts | posted percentages or proportions × denominators, rounded (kept only if within 6%); marked ≈ | forest plots |
| Standard errors | posted SD (÷√n), SE, or interval (÷ 2z at its level) | measurements; pooling |
| Mean differences and intervals | two groups' posted values and standard errors; marked * | measurements |
| Several doses combined | posted group values weighted by people; posted counts added | forest plots, measurements |
| A difference posted as comparison minus treatment, negated | the posted value | pooling and colouring only; the posted value is what's shown |
| Pooled estimates, prediction intervals, I² | the above | ◆ diamonds |
| Centred relative risks (×) | each study's relative risk ÷ its average over US adults | your hero's risks |
| Population attributable fractions, attributable DALYs | relative risks, exposure spreads, WHO DALYs | burden by risk factor |
| US distributions: shares, band means, nine equal slices | NHIS 2019 and NHANES 2017–2020 records, weighted with the surveys' own weights; drinks a week from how often (each answer's middle: "nearly every day" 5.5 a week, "2–3 times a month" 2.5 a month…) × drinks on a drinking day | centring your hero's risks |
| Diet distributions | NCI's published percentiles, joined by straight lines and held at the 5th and 95th beyond; fruit and vegetables' two spreads added slice by slice (an assumption, said on screen) | centring |
| Weight's part through blood pressure in dying of any cause | Lu 2014's total and blood-pressure-adjusted hazard ratios, × the hero's heart disease and stroke deaths | your hero's risks |
| E-values (VanderWeele and Ding 2017: RR + √(RR × (RR − 1)), of the estimate and of the interval's end nearer 1). Hazard ratios are used as risk ratios, which is close when the outcome is rare | each food's lead results | food page; "Why food evidence is hard" |
| "108 of these 125 lie between 0.85 and 1.18" | counted from the map | map |
| Shares of people who eat a food and smoke, exercise, have a degree and so on; and which foods are eaten together | NHANES 2017–March 2020 recalls and interviews | food page; "Why food evidence is hard" |
| Day-to-day reliability (intraclass correlation) of 6 nutrients per calorie, energy and the foods, and the days of recall for a correlation of 0.9 or 0.8 with usual intake (r² ÷ (1 − r²) × (1 − ICC) ÷ ICC) | the same two recalls | "Why food evidence is hard" |
| Cured meat's usual intakes in grams | NCI's published percentiles in ounces × 28.35 | "Why food evidence is hard" |
| People in 1,000 over ten years with one habit changed, and how many would have to change for one fewer case | the risk engine | your hero's food chart |
| Diabetes deaths' rate among people with diabetes | everyone's rate ÷ the share with diabetes (CDC) | your hero's risks |
| Rate ratio of about 8 for cholera in 1854 | Snow's counts as CDC prints them (419 deaths among 98,862; 80 among 154,615) | "Epidemiology basics" sheet |
| Odds ratio 7.2 for the prison tuberculosis outbreak | CDC's counts (28, 129, 4, 133); CDC's own risk ratio, 6.1, is shown as printed | "RR, OR, HR" sheet |
| Risk difference −31.1 points, 1 ÷ 0.311 ≈ 3, and 1 ÷ 0.28 = 3.6 for the chickenpox outbreak | CDC's risks (11.8%, 42.9%) and risk ratio (0.28) | "RR, OR, HR" sheet |
| The risk ratio behind an odds ratio of 2 | OR ÷ (1 − p + p × OR) | "RR, OR, HR" sheet |
| 1.17 per 50 g → 1.37 per 100 g | Schwingshackl 2018's reported 1.17, squared (assumes each 50 g multiplies the risk by the same amount; said beside it) | "RR, OR, HR" sheet |

## Made-up numbers and large assumptions

"Against best practice" means a careful epidemiologist would not do it this way. Status: **open** (in the tab now), **fixed**, or **hidden**.

| # | Where | What | Against best practice? | Proposed fix | Status |
|---|---|---|---|---|---|
| T1 | Trials | Posted numbers changed: rounded to 4 figures, converted to other units (930), signs turned (983), 90%/99% intervals rescaled to 95% (542) | Yes: reported numbers must be shown as reported | Show exactly as posted; keep other units apart; mark direction and level | **fixed 2026-12-22** |
| H1 | Your hero's risks, burden by factor | Factors multiplied as if independent, though weight works partly through blood pressure, cholesterol and diabetes, and diet factors overlap. Weight was double counted with blood pressure and cholesterol | Yes: GBD adjusts with mediation factors | Heart disease and stroke now use Lu 2014's hazard ratios adjusted for blood pressure (1.19 and 1.06 per 5 kg/m², against 1.27 and 1.18 unadjusted), as reported; dying of any cause takes off weight's part through blood pressure (worked out from Lu's two figures); the burden weight causes uses Lu's unadjusted figures, as GBD counts each factor's whole effect. Still open: weight's smaller part through cholesterol (Lu gives no blood-pressure-and-cholesterol figure in its text) | **fixed in part 2026-12-23** |
| H2 | Alcohol, dying of any cause | Death-rate ratios (1.05, 1.15, 1.5) worked out by me from Wood 2018's years of life lost | Yes | Wood 2018's own hazard ratios by category are only in a figure image, which couldn't be read; replaced by Zhao 2023's reported relative risks against lifetime non-drinkers, by sex (men 0.94, 1.01, 1.15, 1.34 and women 0.99, 1.21, 1.34, 1.61 for 1.3–25, 25–45, 45–65, 65+ g a day; 1.26 for former and 0.96 for occasional drinkers, all drinkers) | **fixed 2026-12-23** |
| H3 | Centring | Approximate US spreads, not survey data (BMI bands, exercise bands, drinking, blood pressure and cholesterol with assumed SDs, diet SDs assumed normal, former smokers, a 1.1/0.9 smoking split) | Yes | Computed from survey microdata (`scripts/health_surveys.py`, `src/lib/health/survey-data.ts`): NHIS 2019 smoking by sex and age; NHANES 2017–March 2020 measured BMI bands, blood pressure and cholesterol (nine equal slices by sex and decade, no normal curve), leisure exercise bands and drinking, by sex (and age), weighted; NCI's published usual-intake percentiles for food | **fixed 2026-12-23** |
| H4 | Family history | Made-up prevalences used for centring (15%; 8%, 1%, 0.1%; 8%; 8% and 1%) | Yes | The published prevalences couldn't be reached (paywalled, or PubMed blocks automated reading), so family history is now each study's relative risk against no family history, uncentred; said on screen (these risks run a little high for everyone) | **fixed 2026-12-23** (uncentred) |
| H5 | Deaths from diabetes | 95% assumed to happen in people with diabetes | Yes | Deaths from diabetes happen only in people who have it (diagnosed or not): the rate among them is everyone's ÷ the share with it, times the hero's chance of having it | **fixed 2026-12-23** |
| H6 | Dying of any cause | A floor at 30% of the average person's rate | Yes | Removed: in a sweep of 3,000 random heroes (7,988 hero-years) it never applied (lowest ratio 0.71); only "not below 0" is kept | **fixed 2026-12-23** |
| H7 | Healthy years, this year's DALYs | Relative risks for dying of a disease used for years lived with it | Yes | Years lived with illness now follow only relative risks for getting a disease (cancers) or having it (diabetes: the hero's chance against everyone's); heart disease, stroke, COPD and the rest stay at the average person's | **fixed 2026-12-23** |
| H8 | Smoking | One fixed relative risk for former smokers, whenever they quit | A simplification | Use relative risks by years since quitting (Thun 2013, NHIS linked mortality) | open |
| H9 | BRCA | Yearly cancer rates by decade fitted by me to Kuchenbaecker 2017's cumulative risks | Derived, not reported | Use the age-specific incidence the paper reports | open |
| H10 | Exercise | Typical MET-hours in each band were my choice | Yes | Each band's mean from NHANES (Arem's 3 METs for moderate, 6 for vigorous); ×1.5 to Smith 2016's scale (4.5 METs for moderate) | **fixed 2026-12-23** |
| H11 | Burden by factor, healthy twin | Healthiest levels chosen by me, some unlike GBD's: total cholesterol 170 mg/dL (GBD uses LDL), 300 minutes' exercise, 10 servings of fruit and vegetables, 3 of whole grains, 20 g nuts, no alcohol at any age | Partly | Use GBD 2021's published healthiest levels (TMRELs) exactly | open |
| H12 | Your hero, "what habits cost" | Relative risks from observational studies read as what changing a habit would do (confounding, reverse causation) | Inherent in the evidence | Kept, with a caveat on screen; could show each study's range | open (caveated) |
| H13 | Your hero, getting diabetes | Meat's effect used Schwingshackl 2017's curves (processed meat 1.29 at 35 g a day). A 2024 pooling of 1.97 million adults (Li 2024, PubMed 39174161) reports less: 1.15 (1.11–1.20) per 50 g of processed meat, 1.10 (1.06–1.15) per 100 g of red meat | Published figures, but newer and larger evidence disagreed | Li 2024's hazard ratios for meat (the user approved it). Assumed, and said on screen: each further 50 g or 100 g multiplies the risk by the same again, up to 100 g a day of processed and 200 g of red meat (the caps already used for bowel cancer). The numbers are from PubMed's abstract; the paper has a correction notice (PubMed 39818224) whose text PubMed doesn't give | **fixed 2026-12-27** |
| N1 | "Make a harmless food look good" | A false link from smoking and exercise alone (Bross 1966): relative risks of 2.8 (Thun 2013) and 1.45 (1 ÷ 0.69, Arem 2015), the two habits unrelated, former smokers counted as non-smokers, adjusting removes the same share of both | A teaching sum, not an estimate for a food; said on screen | Joint shares from NHANES (smoking and exercise together) | open (labelled) |
| N2 | "What the mistakes do to the answer" | Classical error: mistakes are random, unrelated to the truth, disease or other foods, so seen = truth to the power λ. Real reporting is also biased | A simplification; said on screen, with papers showing error can exaggerate | None planned | open (labelled) |
| N3 | "The curve that's true, and the curve a study draws" | Made-up: 20,000 people, 5 servings on average with a spread of 2, three invented true curves, normal errors | Simulated; the figure itself says so | None planned | open (labelled) |
| N4 | Deep dives | Food, disease, direction and contrast read from abstracts by rules; 12 of 100 checked results had at least one of these wrong | Yes, for anything but browsing | Hand-check the results of a food before using them for a number | open (labelled) |
| N5 | "Watch for" | Which biases apply to each paper: one reader's judgement from a fixed list, not ROBINS-E or RoB 2 | Partly | Formal risk-of-bias ratings for the lead reviews (AMSTAR 2) | open (labelled) |
| N6 | "In short" on each food | Our own reading of the evidence, one or two sentences | A judgement; labelled "our reading" | | open (labelled) |
| N7 | "New to this? Start here" demo, and examples in the two new sheets | Two groups of 100 made-up people; the hazard ratio is worked out as ln(1 − p₁) ÷ ln(1 − p₀), as if the hazards kept the same ratio throughout. In the sheets, the prevalence and incidence example, the screening example (1% have it, 90% and 95%) and the starting risks are made up | Teaching examples; each says "made-up" where it's shown | | open (labelled) |
| N8 | Food evidence and clinical trials: "from China" | A paper is from China if its first author works there (Hong Kong and Macau included; Taiwan isn't) or everyone it studied lives there; a trial, if every site is there, or it lists no sites and its sponsor or investigator works there or its title says its people are Chinese. Reviews and international trials that include some people in China stay, because their results can't be split (about 1,860 such trials) | A judgement about where the line goes; said on screen | | open (labelled) |
| N9 | Map, "per serving" | Two of Schwingshackl's reviews (28446499, 29039970) print "per daily serving" without giving its size in the abstract; the note beside them gives the sizes their sister reviews use (30 g of whole grains, 100 g of vegetables, fruit, fish or red meat, 28 g of nuts, 50 g of processed meat, 250 mL of drinks) | Probably the same, but not printed in those abstracts | Read both papers in full | open (labelled) |
| N10 | Trials on the foods' graphs | ▲ solid or hollow: hollow if its people already had the disease or, for deaths, were already ill with heart disease or cancer; ▼ if the trial tested eating less | Our own reading of each abstract | | open (labelled) |
| T2 | Trials | Comparators, treatment names, outcome kinds, measure families and "change from the start" found from words in titles and arm types; misclassification possible | A judgement | Review by hand for the main conditions; flag uncertain ones | open |
| T3 | Trials | Odds ratios shown for common outcomes, where they overstate the risk ratio | Misleading | Counted main results now show risk ratios (Katz's interval), worked out from the counts; deaths and serious side effects stay as odds ratios (rare, so close to risk ratios, and pooled by Mantel–Haenszel) | **fixed 2026-12-23** |
| T4 | Trials | "Time to first…" outcomes shown as counts, ignoring follow-up | Yes | Left out of the counted plot; the trial's own hazard ratio is shown instead, where it posted one | **fixed 2026-12-23** |
| T5 | Trials | Pooled across trials of different lengths and people, with no risk-of-bias check; registry results only | Labelled exploratory | Add risk-of-bias flags (blinding, size, sponsor); pool by follow-up length | open (labelled) |
| T6 | Standard of care | ⭐ first choices marked by drug class lists (exenatide starred, though only some GLP-1 drugs have proven heart benefit) | A judgement | Mark drug by drug, citing the guideline's words | open |
| S1–S3 | State estimates | Scaling national burden by state ratios; turning BRFSS shares into distributions (blood pressure and cholesterol from "told it's high", drug use from overdose deaths); the hero's place adjustment capped between 1 and the state's ratio | Yes in parts: the cap is ad hoc, the drug proxy circular, the whole ecological | See "State methods" in the study sheets: compare with GBD, fix H1, calibrate instead of capping | **hidden** |

Things that are standard practice, not flagged: period rates held fixed (as in any period life table); competing risks; centring relative risks on the average person; Woolf intervals with ½ added only to an empty cell for a single trial's odds ratio; Mantel–Haenszel for sparse events; REML with Hartung–Knapp.

## Change history

| Date | Commit | Change to numbers or calculations |
|---|---|---|
| 2026-12-20 | a181c7a | Trials standardised from ClinicalTrials.gov: counted odds ratios (Woolf), trials' own ratios, DerSimonian–Laird pooling |
| 2026-12-20 | d0bddba | Your hero's risks: base rates, centred relative risks, competing risks, life expectancy |
| 2026-12-20 | b66222e | DALYs (WHO GHE) and healthy life expectancy |
| 2026-12-21 | 73675ab | State death and cancer ratios and job fatality rates in your hero's risks |
| 2026-12-21 | 6d5a418 | Burden by risk factor (comparative risk assessment) |
| 2026-12-21 | 70252bc | Diet, drug use and air pollution as risk factors |
| 2026-12-22 | 13ce984 | Salt (through blood pressure, from trials), nuts, sugary drinks, red meat |
| 2026-12-22 | 26d74cf | Getting diabetes: two-state model |
| 2026-12-22 | ad60ca5 | State burden of disease (scaling) |
| 2026-12-22 | 9fd4ff4 | FDA approval and standard of care added (no change to numbers) |
| 2026-12-22 | c7b39db | State risk factors; your hero's place adjustment ("habits explain", capped) |
| 2026-12-22 | 9ee8a45 | Trials' own ratios moved off the counted plots' axis; unlike drugs no longer pooled together; smoking's cost compared with quitting, not never smoking; sotagliflozin unstarred for diabetes |
| 2026-12-22 | 31d43f0 | State estimates hidden. Measured outcomes added: group means, differences, pooled mean differences |
| 2026-12-22 | f6ad453 | Pooling: REML + Hartung–Knapp + prediction intervals; Mantel–Haenszel for deaths and serious side effects; placebo and no-treatment pooled apart. One measure per plot; medians apart from means. Posted 95% intervals of ratios no longer redrawn symmetric |
| 2026-12-23 | f87c7fa | H1: Lu 2014's blood-pressure-adjusted hazard ratios for weight in heart disease and stroke, weight's part through blood pressure taken off dying of any cause, Lu's total figures for weight's burden. H2: Zhao 2023's relative risks for alcohol and dying of any cause. H3, H10: centring from NHIS 2019, NHANES 2017–2020 and NCI's published percentiles (`scripts/health_surveys.py`). H4: family history against none. H5: diabetes deaths only in people with it. H6: floor removed. H7: years lived with illness only from relative risks for getting or having a disease. T3: risk ratios for counted main results. T4: timed outcomes left to hazard ratios |
| 2026-12-22 | 840df0d | Rule 1 applied: posted values no longer rounded; values in other units no longer converted (charted apart); differences posted as comparison minus treatment shown as posted (⇄), negated only for pooling; 90%/99% intervals shown as posted, at their level. This log and `CLAUDE.md` added |
| 2026-12-26 | 59ce6ce | Nutrition evidence collected: 224 effect sizes from 92 papers, exactly as printed (`docs/nutrition-evidence.md`). Not in the app yet; no change to the tab's numbers |
| 2026-12-26 | b47619a | **Food and disease added**: map, food page with deep dives, dose curves, trials check, whole diets, swaps, your hero, supplements, disagreements, and the page "Why food evidence is hard" (N1–N6 above). Evidence grown to 259 effect sizes from 112 papers with each paper's people, methods and likely biases, and 17 dose curves. No change to your hero's numbers; H13 is still open |
| 2026-12-26 | ae9380c | Two new sheets, "Epidemiology basics" and "RR, OR, HR: what they mean", and a demo of the measures (N7). Reported examples are shown as printed: CDC's Principles of Epidemiology (cholera, tuberculosis, chickenpox, cruise ships), Schwingshackl 2018, Iuliano 2021, Sesso 2008, Lane 2024, Chiavaroli 2019. No change to any of the tab's numbers |
| 2026-12-27 | 950818c | **Your hero, getting diabetes: meat follows Li 2024** instead of Schwingshackl 2017 (H13): 1.15 (95% CI 1.11–1.20) per 50 g a day of processed meat, 1.10 (1.06–1.15) per 100 g of unprocessed red meat. Whole grains, fruit and vegetables still follow Schwingshackl 2017. Lifetime chance of diabetes for a typical 45-year-old woman (man), worked out by the model: with no meat 17.3% → 19.3% (19.2% → 22.0%); with 7 servings a week of each 26.1% → 23.7% (28.5% → 26.8%). Burden by risk factor (its diabetes part) changes with it. Data files are now kept zipped (`name.json.gz`); nothing in them changed |
| 2026-12-27 | 4615a12 | **Studies from China taken out** (N8). *Food evidence:* 21 papers replaced by the best one from elsewhere, or dropped where there was none (legumes and bowel cancer is now a dash); 7 dose curves removed and 3 added. Now 262 effect sizes from 115 papers and 13 curves. *Deep dives:* 1,076 reviews, 824 cohorts, 278 trials and 221 genetic studies taken off the foods' lists (11,873 different papers left, from 14,025). *Clinical trials:* 1,154 of 76,772 taken out of the tab and the database (75,618 left; 48,020 randomised; 233,013 comparisons), so pooled estimates change where they counted. *Your hero, getting diabetes:* smoking follows Willi 2007 (JAMA, PubMed 18073361: 1.44 current, 1.23 former, against people who don't smoke) instead of Pan 2015 (1.37, 1.14). |
| 2026-12-27 | 4615a12 | **Map reviewed cell by cell.** Lead results changed: processed meat and type 2 diabetes 1.37 (1.22–1.55) → 1.15 (1.11–1.20), red meat 1.17 (1.08–1.26) → 1.10 (1.06–1.15), both Li 2024, as your hero already used; nuts and high blood pressure 0.70 (0.45–1.08) → 0.80 (0.71–0.89), Metoudi 2026; nuts and heart disease 0.67 (0.43–1.05) → 0.71 (0.63–0.80), Aune 2016. The earlier results stay beside them. Notes added where a number needs explaining (regions that disagree, illness changing what people drink, few studies, serving sizes: N9). A wrong sentence in one study card, on red meat and region (28397016), corrected. |
| 2026-12-27 | 4615a12 | **Trials on the foods' graphs** (▲, N10): 111 hand-checked results from 79 randomised trials. 11 of those trials had been listed among the cohorts, because PubMed doesn't label them as trials (PREDIMED's 2018 report among them). Those trials' people, length and place are now read by hand too: the program had taken "aged 50 to 79 years" and visit times for lengths. On the map, "three cups a day vs none" and the like were tagged H/L by mistake, and now say "vs 0". |

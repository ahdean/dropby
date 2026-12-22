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
| 🧪 Randomised trials | ClinicalTrials.gov results (76,772 studies, retrieved 2026-12-20); He 2013 Cochrane review of salt-reduction trials |
| 🔭 Observational studies (relative risks) | Thun 2013 (smoking); Global BMI Mortality Collaboration 2016, PSC 2009 (weight); Lewington 2002 (blood pressure); PSC 2007 (cholesterol); ERFC 2010/2011 (diabetes); Arem 2015, Smith 2016 (exercise); Wood 2018, Hamajima 2002, Llamosas-Falcón 2023 (alcohol); Aune 2016/2017, Micha 2010, Chan 2011, Imamura 2015, Schwingshackl 2017 (food); Larney 2020, Peacock 2021, Stockings 2019 (drugs); Chen and Hoek 2020, Alexeeff 2021 (air); Kuchenbaecker 2017, CGHFBC 2001, Butterworth 2006, Kiciński 2011, Lloyd-Jones 2004 (genes and family); Guh 2009, Pan 2015 (getting diabetes) |
| 📋 Records and surveys | CDC WONDER deaths 2019; U.S. Cancer Statistics; NCHS Leading Causes of Death by state 2015–2017 and Stats of the States 2019; BRFSS 2019; NHIS 2019; NHANES; NSDUH (via SAMHSA totals); NCI usual intakes (NHANES 2007–2010); CDC National Diabetes Statistics Report 2020; BLS fatal work injuries; EPA/CDC PM2.5 by county 2019; Census 2019 populations |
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

### FDA approval and standard of care
- **FDA approval:** Drugs@FDA through openFDA. Names are matched after dropping salts, esters and biologic suffixes. "FDA ✓" means approved for at least one use.
- **Standard of care:** what each condition's main guideline recommends for most adults (first choices and other recommended drugs, curated by drug class), linked to the guideline.

## Numbers worked out from reported ones

These are allowed (obvious calculations), and each is marked where shown:

| Worked out | From | Where |
|---|---|---|
| Odds ratios and their Woolf intervals | posted counts | forest plots |
| Risk ratios, risk differences, numbers needed to treat | posted counts | a trial's detail |
| Counts | posted percentages or proportions × denominators, rounded (kept only if within 6%); marked ≈ | forest plots |
| Standard errors | posted SD (÷√n), SE, or interval (÷ 2z at its level) | measurements; pooling |
| Mean differences and intervals | two groups' posted values and standard errors; marked * | measurements |
| Several doses combined | posted group values weighted by people; posted counts added | forest plots, measurements |
| A difference posted as comparison minus treatment, negated | the posted value | pooling and colouring only; the posted value is what's shown |
| Pooled estimates, prediction intervals, I² | the above | ◆ diamonds |
| Centred relative risks (×) | each study's relative risk ÷ its average over US adults | your hero's risks |
| Population attributable fractions, attributable DALYs | relative risks, exposure spreads, WHO DALYs | burden by risk factor |

## Made-up numbers and large assumptions

"Against best practice" means a careful epidemiologist would not do it this way. Status: **open** (in the tab now), **fixed**, or **hidden**.

| # | Where | What | Against best practice? | Proposed fix | Status |
|---|---|---|---|---|---|
| T1 | Trials | Posted numbers changed: rounded to 4 figures, converted to other units (930), signs turned (983), 90%/99% intervals rescaled to 95% (542) | Yes: reported numbers must be shown as reported | Show exactly as posted; keep other units apart; mark direction and level | **fixed 2026-12-22** |
| H1 | Your hero's risks, burden by factor | Factors multiplied as if independent, though weight works partly through blood pressure, cholesterol and diabetes, and diet factors overlap. Weight is double counted with blood pressure and cholesterol (diabetes is handled). The state check showed heart disease and stroke differences overstated by about 60% | Yes: GBD adjusts with mediation factors; validated calculators use one multivariable model | Apply GBD's published mediation factors for weight; or use a validated equation (the AHA's PREVENT equations) for heart disease and stroke | open |
| H2 | Alcohol, dying of any cause | Death-rate ratios (1.05, 1.15, 1.5 above 100, 200, 350 g a week) worked out by me from Wood 2018's years of life lost, not its reported hazard ratios | Yes, and it breaks rule 1 in spirit | Use Wood 2018's reported hazard ratios directly | open |
| H3 | Centring | Approximate US spreads, not survey data: shares in BMI bands ("NHANES, approximately"); the exercise bands (my estimate); drinks a week ("approximately"); average systolic pressure and cholesterol by decade, with SDs of 16 mmHg and 38 mg/dL; spreads of fruit and vegetables (SD 2.1 servings), whole grains (0.78), processed meat (22 g), red meat (0.55/1.1 oz), nuts (8.5 g), all assumed normal; former smokers by age; men × 1.1 and women × 0.9 for smoking | Yes: centring should use the measured distributions | Compute each from NHANES and NHIS microdata (public), by age and sex | open |
| H4 | Family history | How common each family history is (for centring): 15% a parent with early heart disease; 8%, 1%, 0.1% with one, two, three relatives with breast cancer; 8% bowel cancer; 8% and 1% prostate cancer. My estimates | Yes: made-up prevalences | Use published prevalences (NHIS family-history data, Framingham); or show family history against no family history, uncentred | open |
| H5 | Deaths from diabetes | 95% assumed to happen in people with diabetes, 5% in people without | Yes: made-up split | Take it from death-certificate data, or use ERFC's relative risk for dying of diabetes | open |
| H6 | Dying of any cause | A floor: the hero's rate never below 30% of the average person's | Yes: arbitrary | Remove it, after checking how often it binds | open |
| H7 | Healthy years, this year's DALYs | Relative risks for dying of a disease used for years lived with it | Yes: dying and having differ | Use relative risks for getting or having each disease where studies give them; else count deaths only | open |
| H8 | Smoking | One fixed relative risk for former smokers, whenever they quit | A simplification | Use relative risks by years since quitting (Thun 2013, NHIS linked mortality) | open |
| H9 | BRCA | Yearly cancer rates by decade fitted by me to Kuchenbaecker 2017's cumulative risks | Derived, not reported | Use the age-specific incidence the paper reports | open |
| H10 | Exercise | Typical MET-hours in each band (band middles × 1.5 for Smith 2016's scale) | My choice | Take band means from the studies, or NHANES accelerometry | open |
| H11 | Burden by factor, healthy twin | Healthiest levels chosen by me, some unlike GBD's: total cholesterol 170 mg/dL (GBD uses LDL), 300 minutes' exercise, 10 servings of fruit and vegetables, 3 of whole grains, 20 g nuts, no alcohol at any age | Partly | Use GBD 2021's published healthiest levels (TMRELs) exactly | open |
| H12 | Your hero, "what habits cost" | Relative risks from observational studies read as what changing a habit would do (confounding, reverse causation) | Inherent in the evidence | Kept, with a caveat on screen; could show each study's range | open (caveated) |
| T2 | Trials | Comparators, treatment names, outcome kinds, measure families and "change from the start" found from words in titles and arm types; misclassification possible | A judgement | Review by hand for the main conditions; flag uncertain ones | open |
| T3 | Trials | Odds ratios shown for common outcomes, where they overstate the risk ratio | Not wrong, but misleading | Plot risk ratios for counted main outcomes | open |
| T4 | Trials | "Time to first…" outcomes shown as counts, ignoring follow-up | Yes | Show only the trial's hazard ratio for these | open |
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
| 2026-12-22 | (this change) | Rule 1 applied: posted values no longer rounded; values in other units no longer converted (charted apart); differences posted as comparison minus treatment shown as posted (⇄), negated only for pooling; 90%/99% intervals shown as posted, at their level. This log and `CLAUDE.md` added |

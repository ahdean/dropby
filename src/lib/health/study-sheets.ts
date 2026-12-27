/**
 * The Health tab's study sheets: an introduction to epidemiology, what the effect measures mean, then the methods
 * behind the tab's numbers, one sheet a subject. In the Wisdom Cards' study-sheet markup (lib/adventure/study-markup.ts)
 * and shown the same way, at /study/<id> (the id starts "health").
 */

export interface HealthSheet {
  id: string;
  title: string;
  emoji: string;
  blurb: string;
  /** Further reading: Wikipedia articles and official pages. */
  reading: { name: string; url: string; site: string }[];
  source: string;
}

const wiki = (name: string, article = name) => ({ name, url: `https://en.wikipedia.org/wiki/${encodeURIComponent(article.replace(/ /g, "_"))}`, site: "Wikipedia" });

export const HEALTH_SHEETS: HealthSheet[] = [
  {
    id: "healthbasics",
    title: "Epidemiology basics",
    emoji: "🧭",
    blurb: "What epidemiology is, how illness is counted and compared, and the ways a link can fool you.",
    reading: [
      { name: "Principles of Epidemiology in Public Health Practice (free course)", url: "https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/index.html", site: "CDC" },
      wiki("Epidemiology"),
      wiki("1854 Broad Street cholera outbreak"),
      wiki("Confounding"),
      wiki("Bradford Hill criteria"),
      wiki("Prevalence"),
      wiki("Incidence", "Incidence (epidemiology)"),
    ],
    source: String.raw`
# Why do some groups of people get ill more than others? How that's counted, compared and explained.
## What it is
> CDC's definition: "the study of the distribution and determinants of health-related states or events in specified populations", and using it to control health problems
t: Distribution :: who gets it, where and when: by age, sex, place, season
t: Determinants :: what brings it on or guards against it: germs, genes, habits, air, work, money
- A doctor asks what's wrong with this person; an epidemiologist asks why this group has more of it than that one
flow: Count it → Compare groups → Rule out other explanations → Act | the whole job in four steps
## The four parts of every question
t: Population :: everyone the question is about; a study looks at a sample of them
t: Exposure :: the thing that might matter: a food, a drug, smoking, a job, a gene (not only germs)
t: Comparison :: the people it's compared with; "more likely" always means more likely than someone
t: Outcome :: what's counted: a heart attack, a death, a blood pressure
- "Does eating processed meat (exposure), against eating less of it (comparison), raise adults' (population) chance of bowel cancer (outcome)?"
## Counting illness
t: Prevalence :: everyone who has it now, new and old, as a share of the population
t: Incidence :: only the new cases, over a stretch of time
| 1,000 people (made-up numbers) | Sum | Result
| 50 already have it on January 1 | 50 ÷ 1,000 | prevalence 5%
| 10 of the other 950 get it that year | 10 ÷ 950 | incidence 1.1% a year
> A bath: incidence is the tap, prevalence is the water in the tub, and getting better or dying is the drain
f: prevalence ≈ incidence × how long it lasts | when things are steady and it isn't common
- So a treatment that keeps people alive **raises** prevalence, even as nothing gets worse
t: Person-years :: people × years watched: 100 people for 2 years, or 200 for 1, are both 200 person-years; rates are counted per person-year when people are followed for different lengths of time
t: Case fatality :: of those who get it, the share who die of it; mortality counts deaths among everyone
## Comparing groups: cholera in London, 1854
- John Snow suspected the water. Two companies' pipes ran down the same streets, so the homes were alike in most other ways
| Water company | In the homes | Died | Per 1,000
| Southwark | 98,862 | 419 | 4.2
| Lambeth | 154,615 | 80 | 0.5
- Southwark and Vauxhall still took its water from the dirty Thames in London; Lambeth had moved upstream to cleaner water
f: rate ratio = {419 ÷ 98,862 // 80 ÷ 154,615} ≈ 8 | worked out here from CDC's table of Snow's counts
- About 8 times the death rate, before germs were known to cause disease: you can often stop something before you know how it works
> RR, OR and HR are all ways to put "how many times as likely" into one number: see the next sheet
## Kinds of study, weakest first (for finding a cause)
| Study | In a sentence | Main weakness
| Ecological | compares places or years, not people | the ill may not be the exposed
| Cross-sectional | a survey at one moment | which came first?
| Case-control | takes the ill and the well, and looks back | memory; who was picked
| Cohort | follows people forward and waits | the groups differ in other ways
| Randomised trial | assigns people by chance | short, costly, picked volunteers
- Reviews and meta-analyses put many studies together: as good as what goes in
- It depends on the question: no trial can assign smoking or age, and rare harms show up in cohorts, not small trials
## A link has five possible explanations
t: Chance :: a fluke of who was in the study; intervals and p-values are about this **only**
t: Bias :: the way people were picked, measured or lost tilts the answer; a bigger study doesn't fix it
t: Confounding :: a third thing goes with both. Coffee drinkers once had more lung cancer: more of them smoked
t: Reverse causation :: the illness came first: people who feel ill lose weight or give up alcohol
t: Cause :: what's left when the other four don't explain it
## Common biases
t: Selection bias :: who joins or stays differs from who doesn't (healthy volunteers, people who drop out)
t: Recall bias :: ill people search their memory harder than well people do
t: Measurement error :: people misreport what they eat; random error usually shrinks a link towards "no difference"
t: Healthy-user bias :: people who do one healthy thing tend to do others
t: Publication bias :: striking results get published, dull ones stay in a drawer
## Dealing with confounding
- **Randomise**: chance evens out everything, even what no one measured
- **Restrict** or **match**: compare like with like (only non-smokers; same age and sex)
- **Stratify**: work it out within each group, then combine
- **Adjust**: a regression model that compares people as if they were alike in what was measured
> "Adjusted for age, sex and smoking" can't adjust for what wasn't asked or was measured badly: what's left is residual confounding
## Is it a cause? (Bradford Hill, 1965)
- **It came first**: the one thing a cause must do
- Strong link; seen again and again, by different methods, in different people
- More of it, more illness (a dose-response)
- Taking it away helps; it fits what's known of the body
- None of these is proof on its own; he called them viewpoints, not rules
## When the effect really differs
t: Effect modification (interaction) :: the same exposure does more in some people than in others, such as a vaccine that protects the young better than the old
- Confounding is a nuisance to remove; effect modification is a finding to report
t: Generalising :: a result from 60-year-old men may not hold for 30-year-old women: ask who was studied
## Tests and screening
t: Sensitivity :: of those who have it, the share the test catches
t: Specificity :: of those who don't, the share it clears
| 1,000 people, 1% have it (made-up) | Test + | Test −
| Have it: 10 | 9 | 1
| Don't: 990 | 50 | 940
f: chance a + is right = {9 // 9 + 50} ≈ 15% | a good test (90% and 95%) for a rare disease is still mostly false alarms
## Outbreaks
t: Endemic :: always about at its usual level; **epidemic**: more than expected; **pandemic**: across the world
t: R₀ :: how many people one case infects, on average, when no one is immune; above 1 it spreads, below 1 it dies out
flow: Confirm it's real → Define a case → Find cases → When, where, who → Guess the source → Test it → Stop it
## Prevention
| Stage | Aim | Example
| Primary | stop it starting | vaccines, not smoking
| Secondary | catch it early | screening for bowel cancer
| Tertiary | limit the harm | rehabilitation after a stroke
## Reading a health headline
- What kind of study, in whom, for how long?
- Compared with whom?
- How big is it as an **absolute** risk, not only "50% more"?
- Does the interval include "no difference"?
- What else could explain it? Is it one study, or many that agree? Who paid?
`,
  },
  {
    id: "healthratios",
    title: "RR, OR, HR: what they mean",
    emoji: "⚖️",
    blurb: "Risk ratios, odds ratios, hazard ratios and differences in plain words, with real examples and the traps.",
    reading: [
      wiki("Relative risk"),
      wiki("Odds ratio"),
      wiki("Hazard ratio"),
      wiki("Effect size"),
      { name: "Measures of association (Principles of Epidemiology, lesson 3)", url: "https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/lesson3/section5.html", site: "CDC" },
      { name: "Processed meat and bowel cancer: Schwingshackl 2018", url: "https://pubmed.ncbi.nlm.nih.gov/29210053/", site: "PubMed" },
      { name: "Dairy foods and fractures, a trial: Iuliano 2021", url: "https://pubmed.ncbi.nlm.nih.gov/34670754/", site: "PubMed" },
      { name: "Ultra-processed food: Lane 2024", url: "https://pubmed.ncbi.nlm.nih.gov/38418082/", site: "PubMed" },
      { name: "DASH diet: Chiavaroli 2019", url: "https://pubmed.ncbi.nlm.nih.gov/30764511/", site: "PubMed" },
      { name: "Vitamin C trial: Sesso 2008", url: "https://pubmed.ncbi.nlm.nih.gov/18997197/", site: "PubMed" },
    ],
    source: String.raw`
# An effect measure puts the gap between two groups into one number. Ratios: 1 is no difference. Differences: 0 is.
## In one minute
- A **ratio** (RR, OR, HR) says how many **times** as likely; **1 means no difference**
- A **difference** (in risk or in averages) says how many **more or fewer**; **0 means no difference**
| You read | It means
| 0.50 | half as likely: 50% lower
| 0.80 | 20% lower
| 1.00 | no difference
| 1.17 | 17% higher
| 2.00 | twice as likely: 100% higher
f: % higher or lower = (ratio − 1) × 100
> Below 1 isn't always good: fewer deaths is good, fewer recoveries isn't. Check what's being counted
## RR: risk ratio (or relative risk)
f: RR = {risk in one group // risk in the comparison group}
- Tuberculosis in a South Carolina prison, 1999 (CDC):
| | Got TB | Didn't | Risk
| East wing | 28 | 129 | 28 ÷ 157 = 17.8%
| West wing | 4 | 133 | 4 ÷ 137 = 2.9%
f: RR = {17.8 // 2.9} = 6.1 | people in the East wing were 6.1 times as likely to get TB
- Chickenpox in Oregon, 2002 (CDC): 11.8% of vaccinated children got it and 42.9% of unvaccinated ones: RR 0.28, about a quarter as likely
- The easiest to understand. It needs everyone's risk, so it comes from cohorts and trials
## OR: odds ratio
f: odds = {people who got it // people who didn't} | a 20% risk is odds of 20 : 80, or 0.25
f: OR = {odds in one group // odds in the other} = {a × d // b × c}
- The same prison: ⟦{28 × 133 // 129 × 4}⟧ = 7.2 (worked out here), further from 1 than its RR of 6.1
- **Why use it at all?** A case-control study picks how many ill and well people to include, so it can't know anyone's risk; the OR still comes out right. Logistic regression gives ORs too
- Read it as "times the **odds**", not "times as likely"
> Rare outcome (under about 10%): OR ≈ RR. Common outcome: the OR overstates it, always further from 1 than the RR
## What an odds ratio of 2 really means
| Comparison group's risk | The RR behind an OR of 2
| 1% | 1.98
| 10% | 1.82
| 20% | 1.67
| 50% | 1.33
f: RR = {OR // 1 − p + p × OR} | p: the comparison group's risk (worked out here)
plot: 2/(1+x) [0,1] [1,2.1] | the RR behind an OR of 2, as the comparison group's risk goes from 0 to 1 (100%)
## HR: hazard ratio
t: Hazard :: the chance of it happening right now, to someone it hasn't happened to yet
- Compares **how fast** events come in over the whole follow-up, so it can use people who left early or were followed for different times
- A trial in 60 Australian care homes: broken bones with more milk, yoghurt and cheese on the menu, against the usual menu: hazard ratio 0.67, 95% confidence interval 0.48 to 0.93 (Iuliano 2021)
- Read it as "at any moment, breaks came at 0.67 times the rate", not "33% of people were saved": 121 breaks against 203, among about 7,000 residents
- One HR assumes the gap holds steady; if a treatment harms early and helps late, one number hides it
- Close to the RR when few people have the event
## Others in the same family
t: Rate ratio (IRR) :: a ratio of rates over time: 11.6 clinic visits for coughs and colds per 1,000 cruise tourists a week in 1998, against 5.3 in 1997, is 2.2 (CDC)
t: Prevalence ratio :: how many times as many **have** it, from a survey
t: Standardised mortality ratio (SMR) :: deaths seen ÷ deaths expected at the population's rates
## Differences: how many more or fewer?
t: Risk difference (absolute risk) :: one risk minus the other. The chickenpox example: 11.8% − 42.9% = −31.1 points, 31 fewer cases per 100 children (worked out here)
t: Number needed to treat (NNT) :: 1 ÷ the risk difference: 1 ÷ 0.311 ≈ 3 children vaccinated for each case prevented there (worked out here)
t: Mean difference (MD) :: the gap between two averages, for things you measure. DASH diet and the top blood pressure number: MD −5.2 mmHg (95% CI −7.0 to −3.4) (Chiavaroli 2019)
t: Standardised mean difference (SMD) :: a mean difference in standard deviations, to combine different scales. Rule of thumb: 0.2 small, 0.5 medium, 0.8 large
## The interval in brackets
- "RR 1.17, 95% CI 1.10, 1.23" (bowel cancer per 50 g of processed meat a day, Schwingshackl 2018): the best estimate is 1.17; true values from 1.10 to 1.23 fit the data well
- **Leaves out 1** (for a ratio): hard to put down to chance alone
- **Includes 1**: could be no difference. Vitamin C and heart attacks: HR 1.04 [95% CI 0.87–1.24] (Sesso 2008): somewhere from 13% fewer to 24% more
- Including 1 doesn't prove "no effect": a wide interval means not enough people to tell
> The interval covers chance only. Bias and confounding aren't in it: a narrow interval can sit round a wrong answer
## Per what? Against whom?
- "Per 50 g a day", "per serving" and "most against least" are different steps, so their numbers can't be lined up side by side
f: 1.17 per 50 g → 1.17² ≈ 1.37 per 100 g | worked out here, if each 50 g multiplies the risk by the same amount
- "Most against least": ultra-processed food and type 2 diabetes, odds ratio 1.40, 1.23 to 1.59 (Lane 2024)
- Always ask who the comparison group is: never smokers, or everyone else?
## Relative or absolute?
| Starting risk (made-up) | With RR 1.5 | Extra cases per 1,000
| 40% | 60% | 200
| 4% | 6% | 20
| 0.04% | 0.06% | 0.2
- The same "50% more" can be a lot or next to nothing: you need the starting risk to tell
- Percent and percentage **points** differ: from 4% to 6% is 50% more, or 2 points more
## Which one will I see?
| Measure | Comes from | No difference
| RR | cohorts, trials | 1
| OR | case-control studies, logistic regression | 1
| HR | anything followed over time | 1
| Risk difference | trials, cohorts | 0
| Mean difference | trials of things measured | 0
- In this tab: food links are mostly RR and HR; the trial plots pool OR; blood pressure, HbA1c and weight use mean differences
## Traps
- An OR reported as "times as likely"
- "6.1 times as likely" is 510% **more** likely, not 610%
- 0.5 and 2 are the same size of effect in opposite directions; that's why plots of ratios use a log scale
- Swap the groups and the ratio flips: 1 ÷ 0.28 = 3.6 (unvaccinated against vaccinated)
- A ratio says how big a link is, not whether it's a cause: a trial's RR is an effect, a cohort's RR is a link
`,
  },
  {
    id: "healthevidence",
    title: "Kinds of evidence",
    emoji: "🔬",
    blurb: "Trials, observational studies, records, surveys and models: what each can tell us, and the biases to watch for.",
    reading: [
      wiki("Randomized controlled trial"),
      wiki("Observational study"),
      wiki("Confounding"),
      wiki("Bradford Hill criteria"),
      wiki("GRADE approach", "GRADE approach"),
      { name: "Health in Numbers: Quantitative Methods in Clinical and Public Health Research", url: "https://pll.harvard.edu/course/health-numbers-quantitative-methods-clinical-public-health-research", site: "Harvard" },
    ],
    source: String.raw`
# Where health numbers come from, and how far each kind can be trusted.
## The two big kinds
t: Randomised controlled trial (RCT) 🧪 :: people are assigned by chance to a treatment or a comparison (a placebo, usual care, another drug); chance makes the groups alike in everything, seen and unseen, so a difference in outcomes is the treatment's doing
t: Observational study 🔭 :: people are watched as they live: who smokes, eats or works how is their own doing, so the groups differ in other ways too
- Only observational evidence exists for what no one can be assigned: age, sex, genes, years of smoking, where someone lives
- Trials answer "what does this treatment do?"; observational studies answer "who gets ill, and with what?"
## Observational designs
| Design | How | Good for | Weak spot
| Cohort | follow people with and without an exposure forward in time | rates, many outcomes, relative risks | slow and costly; confounding
| Case-control | compare people with a disease (cases) with people without (controls), looking back | rare diseases | recall and selection bias; gives odds ratios
| Cross-sectional | one snapshot, as in a survey | prevalence (how many have it) | can't tell which came first
| Ecological | compare places or years, not people | spotting patterns | what's true of places needn't be of people
## Records, surveys and models
t: Vital statistics :: every death certificate (NCHS, CDC WONDER): what people die of, by age, sex and place
t: Registries :: every new cancer (U.S. Cancer Statistics)
t: Surveys :: a sample asked, or examined (BRFSS, NHIS, NHANES, NSDUH): how many smoke, weigh what, have a condition
t: Modelled estimates :: data joined up by a model to fill gaps (WHO's and GBD's burden of disease)
## Pooling studies
t: Systematic review :: finds every study on a question by a method stated beforehand, so none is cherry-picked
t: Meta-analysis :: combines their results, weighting the more precise more (see Meta-analysis and forest plots)
t: Dose-response meta-analysis :: how risk changes per unit: per 10 g of alcohol a day, per 5 BMI units
## How sure? (GRADE)
- Trials start at **high** certainty and observational studies at **low**; rated down for bias, inconsistency, indirectness, imprecision or publication bias; observational studies rated up for a large effect or a clear dose-response
| Certainty | Means
| High | further research is very unlikely to change it
| Moderate | likely close to the truth
| Low | may be substantially different
| Very low | very uncertain
## Bias
t: Confounding :: a third thing causes both: coffee drinkers once smoked more, so coffee looked like it caused lung cancer
t: Reverse causation :: the illness causes the "exposure": people who are ill lose weight, so thinness can look harmful
t: Healthy-user bias :: people who take vitamins or eat well also tend to exercise, not smoke and see doctors
t: Selection bias :: those studied aren't like everyone: volunteers are healthier
t: Measurement error :: self-reported diet, drink and exercise are rough; random error usually weakens associations (regression dilution)
> Adjusting for confounders helps only for those measured, and measured well: what's left is residual confounding
## Causation (Bradford Hill, 1965)
- Strength · consistency · specificity · temporality (the cause comes first: the one that must hold) · dose-response · plausibility · coherence · experiment · analogy
## In this Health tab
| Part | Evidence
| Trials and forest plots | 🧪 randomised trials (ClinicalTrials.gov)
| Your hero's relative risks | 🔭 cohort studies and their meta-analyses (salt's effect on blood pressure: 🧪 trials)
| The average person's rates | vital statistics (CDC WONDER, NCHS) and cancer registries (USCS)
| How common each habit is | surveys (NHIS, NHANES, BRFSS, NSDUH)
| Burden of disease | modelled estimates (WHO, built mostly from GBD)
| Standard of care | clinical guidelines: expert panels grading all of the above
`,
  },
  {
    id: "healthmeasures",
    title: "Measuring risk",
    emoji: "📏",
    blurb: "Risk, odds, rates and hazards; risk ratios, odds ratios and NNT; absolute against relative risk.",
    reading: [wiki("Relative risk"), wiki("Odds ratio"), wiki("Hazard ratio"), wiki("Number needed to treat"), wiki("Absolute risk reduction", "Risk difference")],
    source: String.raw`
# Risk, odds, rates and hazards; the ratios between groups; absolute against relative.
## One group's chance
f: risk = {people who get it // people at risk} | 10 of 1,000 in a year → 1%
f: odds = {people who get it // people who don't} | 10 : 990 → 0.0101; close to the risk when it's rare
f: rate = {new cases // person-years} | 10 cases in 2,000 person-years → 5 per 1,000 a year
t: Hazard :: the instantaneous rate: the chance, per unit of time, of it happening now to someone it hasn't happened to yet
f: P(within t years) = 1 − e^{−rate × t} | a yearly rate as a chance (the hero's risks go year by year this way)
## Two groups: the 2×2 table
| | Got it | Didn't | Total
| Treatment | a = 20 | b = 980 | 1,000
| Placebo | c = 40 | d = 960 | 1,000
f: risk ratio RR = {a/(a + b) // c/(c + d)} = {2% // 4%} = 0.50
f: odds ratio OR = {a × d // b × c} = {20 × 960 // 980 × 40} = 0.49
f: risk difference = 2% − 4% = −2 percentage points
f: NNT = {1 // |risk difference|} = {1 // 0.02} = 50 | treat 50 people for one to be spared it; for a harm, the number needed to harm (NNH)
t: Hazard ratio (HR) :: the ratio of hazards over the follow-up (from a Cox model); used when people are followed for different lengths of time
t: Rate ratio (IRR) :: the ratio of rates (events per person-time)
> OR ≈ RR when the outcome is rare (under ~10%); for common outcomes the OR lies further from 1
## Absolute and relative
- ×2 on a one-in-a-million risk is still tiny; on a one-in-ten risk it's large
- Headlines quote relative risk ("halves your risk"); decisions need the absolute risk too ("from 4% to 2%")
| Starting risk | With RR 0.5 | Absolute fall | NNT
| 40% | 20% | 20 points | 5
| 4% | 2% | 2 points | 50
| 0.4% | 0.2% | 0.2 points | 500
## Against whom?
- Studies compare with a reference (never smokers; BMI 22.5); your hero's × is against the **average** person of the same age and sex
f: × against the average = {RR against the reference // E[RR] across people} | smoking (women, 40s): 2.76 ÷ (1 + 0.15 × 1.76 + 0.11 × 0.45) ≈ 2.1
- E[RR] is the average relative risk across the population: everyone's mix of smokers, ex-smokers and never smokers
## Per unit (log-linear)
- Many risks multiply by the same amount for each step: blood pressure's hazard halves for every 20 mmHg lower (in middle age)
f: RR(x) = RR_{per unit}^{x / unit} | 40 mmHg lower: 0.5² = 0.25
plot: exp(0.0347x) [0,60] [0,8] | a risk doubling every 20 units
## Odds ratios in this tab
- The forest plots show odds ratios from each trial's counts (and the trial's own reported ratios where it gave them)
## Measurements: mean differences
f: MD = mean_{treatment} − mean_{comparison} | no difference is 0 (for a ratio it's 1)
f: SE(MD) = √{SE_T² + SE_C²} | each group's SE = SD ÷ √n
- Usually a change from the start: both groups often improve, so the comparison group's change is taken off
t: Regression to the mean :: people enrolled when their numbers are at their worst drift back towards their usual, treated or not
t: Least-squares mean :: an average adjusted for where people started (analysis of covariance)
- Only the same measure in the same unit is pooled (HbA1c in percentage points, blood pressure in mmHg); medians aren't, having no standard error
- A standardised mean difference (MD ÷ SD) can put different scales together; this tab doesn't
`,
  },
  {
    id: "healthuncertainty",
    title: "Uncertainty: intervals and p-values",
    emoji: "📐",
    blurb: "Standard errors, confidence intervals on the log scale, p-values, power, and what significance does and doesn't mean.",
    reading: [wiki("Confidence interval"), wiki("P-value"), wiki("Standard error"), wiki("Power of a test", "Power (statistics)"), wiki("Multiple comparisons problem")],
    source: String.raw`
# How sure a number is: standard errors, confidence intervals and p-values.
## Standard error
t: Standard error (SE) :: how much an estimate would vary from sample to sample; it shrinks with the square root of the sample size
f: 95% confidence interval = estimate ± 1.96 × SE
## Ratios: work on the log scale
- Ratios are lopsided (0 to ∞, with 1 in the middle), so their intervals are worked out on the log scale and turned back
f: SE(ln OR) = √{1/a + 1/b + 1/c + 1/d} | Woolf's method, used for every trial on the forest plots
f: 95% CI = exp(ln OR ± 1.96 × SE)
- Example: a = 20, b = 980, c = 40, d = 960: ln OR = −0.71, SE = 0.28 → OR 0.49 (0.28 to 0.84)
- A zero count makes a ratio infinite: add ½ to every cell first (Haldane's correction)
## Reading an interval
- A ratio's 95% interval that doesn't cross 1 (a difference's, 0) goes with p < 0.05
- Wide: few events, imprecise · narrow: lots of data
> Strictly: of intervals made this way, 95% contain the true value. It's not quite "a 95% chance this one does"
## p-values
t: p-value :: the chance of a result at least this far from "no effect" if there were truly no effect
f: z = {ln(ratio) // SE} ; p from the normal curve | z = 1.96 → p = 0.05
plot: npdf(x) [-3.5,3.5] [0,0.45] | the 5% beyond ±1.96 is "significant"
- p < 0.05 is a convention, not a law: p = 0.06 isn't "no effect"
- Significant ≠ important: a huge trial can find a trivial difference
- Not significant ≠ no effect: a small trial can miss a real one
## Many outcomes, many chances
- Test 20 outcomes and one will likely reach p < 0.05 by chance alone
- So trials name one **primary** outcome in advance, registered on ClinicalTrials.gov, and treat the rest as secondary
## Power
t: Power :: the chance a trial finds an effect if it's really there; 80–90% is the usual aim. It takes enough people, and enough events
- Rare outcomes (deaths) need very large trials: many trials are too small to show a difference in deaths, so their intervals are wide
`,
  },
  {
    id: "healthmeta",
    title: "Meta-analysis and forest plots",
    emoji: "🌲",
    blurb: "Pooling studies: inverse-variance weights, fixed and random effects (REML, Hartung–Knapp), prediction intervals, rare events (Mantel–Haenszel), heterogeneity (I²), and how to read a forest plot.",
    reading: [
      wiki("Meta-analysis"),
      wiki("Forest plot"),
      wiki("Study heterogeneity"),
      wiki("Funnel plot"),
      wiki("Publication bias"),
      { name: "Cochrane Handbook for Systematic Reviews of Interventions", url: "https://training.cochrane.org/handbook", site: "Cochrane" },
    ],
    source: String.raw`
# Putting trials together: weights, fixed and random effects, heterogeneity, and reading a forest plot.
## Weights
f: w_i = {1 // SE_i²} | inverse variance: the more precise a study, the more it counts
f: pooled ln OR = {Σ w_i × ln OR_i // Σ w_i} ; SE = √{1 // Σ w_i} | fixed effect: assumes one true effect
## Heterogeneity
f: Q = Σ w_i (ln OR_i − pooled)² | if the k studies differ only by chance, Q ≈ k − 1
f: I² = {Q − (k − 1) // Q} | the share of the spread that's real difference: ~25% low, ~50% moderate, ~75% high
## Random effects
f: w_i* = {1 // SE_i² + τ²} | τ²: the variance of the true effects between studies; then pool as before
- Small studies get relatively more weight and the interval widens: honest when trials differ in people, doses and follow-up
t: DerSimonian–Laird :: the old, quick estimate of τ²: max(0, (Q − (k − 1)) ÷ (Σw − Σw²/Σw)); too-narrow intervals with few studies
t: REML :: restricted maximum likelihood: τ² that makes the studies most likely; Cochrane's default now, and this tab's
t: Hartung–Knapp–Sidik–Jonkman :: an interval from the studies' own scatter around the pooled value, with t (k − 1 degrees of freedom) instead of 1.96; kept no narrower than the standard one; used with 3 or more studies
f: prediction interval = pooled ± t_{k−2} × √{τ² + SE²} | where a new study's true effect would probably fall
## Rare events
- Deaths and serious side effects: many trials have none in a group; adding ½ to empty cells pulls odds ratios towards 1
f: OR_MH = {Σ a_i d_i / N_i // Σ b_i c_i / N_i} | Mantel–Haenszel: no correction needed; trials with none in either group add nothing
- Its interval: Robins–Breslow–Greenland. It assumes one common effect (fixed effect); this tab shows the random-effects estimate beside it
- Peto's odds ratio is an alternative for very rare events in trials with equal groups
- This tab pools against placebo and against no treatment separately: they're different comparisons
## Reading a forest plot
- One row a study: the square is its estimate (its size, its weight), the line its 95% interval
- The line at 1: no difference; to its left, fewer on the treatment
- The ◆ diamond: the pooled estimate, its width the interval; a thin line through it, the prediction interval
- The scale is logarithmic, so 0.5 and 2 sit the same distance from 1
> Whether fewer is better depends on the outcome: fewer deaths, good; fewer people improving, bad
## Traps
t: Publication bias :: trials with good news get published more. Posting results on ClinicalTrials.gov (required by US law for many trials since 2008) reduces it; a lopsided funnel plot hints at it
t: Garbage in, garbage out :: pooling biased studies gives a precise, biased answer
t: Apples and oranges :: pooling different outcomes or doses. Here each treatment's trials are shown outcome by outcome; only serious side effects and deaths are pooled
- Trials with several doses against one placebo are combined first, so the placebo group isn't counted twice
## Dose-response meta-analysis
- Each study gives risks at several levels; a curve is fitted through them all: linear on the log scale, or a spline that can bend
- Fruit and vegetables and all-cause deaths: RR 0.73 at 500 g a day and 0.69 at 800 g, against almost none (Aune 2017): the benefit flattens
plot: 0.69 + 0.31exp(-x/250) [0,1000] [0.6,1.05] | a curve that flattens: steep at first, little more past 800 g
`,
  },
  {
    id: "healthtrials",
    title: "Trials, the FDA and standard of care",
    emoji: "💊",
    blurb: "How a drug goes from lab to label, how trials are designed and reported, and who decides what's standard care.",
    reading: [
      wiki("Phases of clinical research"),
      wiki("Blinded experiment"),
      wiki("Intention-to-treat analysis"),
      wiki("Off-label use"),
      { name: "FDA: the drug development process", url: "https://www.fda.gov/patients/learn-about-drug-and-device-approvals/drug-development-process", site: "FDA" },
      { name: "FDA: Demonstrating substantial evidence of effectiveness (draft guidance)", url: "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/demonstrating-substantial-evidence-effectiveness-human-drug-and-biological-products", site: "FDA" },
      { name: "Drugs@FDA", url: "https://www.accessdata.fda.gov/scripts/cder/daf/", site: "FDA" },
      { name: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/", site: "NIH" },
    ],
    source: String.raw`
# How a drug goes from lab to label, how trials are run and reported, and who decides what's standard.
## The road to approval
flow: lab and animal studies → phase 1: safety and dose (tens of people) → phase 2: does it work? (hundreds) → phase 3: against placebo or standard care (thousands) → FDA review → phase 4: after approval
| Application | For
| NDA | a new drug (New Drug Application)
| BLA | a biologic: antibodies, proteins (Biologics License Application)
| ANDA | a generic copy of an approved drug
- The FDA approves a drug for particular uses (indications), written in its label's "Indications and usage"
t: Off-label use :: prescribing an approved drug for another use: legal and common, but the FDA hasn't reviewed it for that
t: Accelerated approval :: on a surrogate (tumour shrinkage, a lab value) reasonably likely to predict benefit; trials must then confirm it
t: Fast track, breakthrough, priority review :: quicker routes for serious diseases with unmet needs
t: Emergency use authorisation :: not an approval (molnupiravir for COVID-19 had one)
- Drugs@FDA covers the drug centre (CDER): brand drugs, generics and therapeutic biologics. Vaccines, blood, cell and gene therapies are approved by CBER; devices by CDRH
## Designing a trial
t: Randomisation :: chance decides who gets what, concealed so no one can steer it
t: Blinding (masking) :: participants, clinicians and assessors don't know who got what; double-blind: participants and investigators
t: Placebo :: a dummy; "usual care" or another drug when a placebo would be wrong
t: Crossover :: each person has both, one after the other
t: Intention to treat :: analyse everyone in the group they were assigned, whatever they took
t: Primary outcome :: the one the trial is built and sized for, named beforehand
t: Surrogate outcome :: a measurement (blood pressure, HbA1c) standing in for what matters (strokes, deaths)
## Approved, yet the lines cross 1
- 1 is no difference (log 0); an odds ratio of 0 would mean nobody on the treatment had it
- A line crossing 1 fits no difference and some benefit or harm: it couldn't tell, which isn't showing there's none
t: Substantial evidence :: the FDA's bar: usually two adequate, well-controlled trials, or one plus confirming evidence, on their pre-named main outcome
- That outcome is often a measurement (HbA1c, blood pressure, symptoms) that a plot of people counted can't show
- Deaths and serious side effects are safety outcomes: trials aren't sized for them, so crossing 1 there is the hoped-for "no clear harm"
- Many trials come after approval: new uses, groups, doses, head-to-head; a miss there doesn't undo the approval
t: Non-inferiority trial :: built to show "no worse than" another drug, within a set margin: crossing 1 is the goal
- Small trials that each cross 1 can, pooled, rule it out
## ClinicalTrials.gov
- US law (FDAAA 801, 2007; widened by the 2017 Final Rule) requires most drug and device trials to register and to post results within a year of finishing
- This tab: 76,772 interventional trials with posted results (48,813 randomised), standardised into each group's counts and each trial's reported ratios
## Standard of care
t: Clinical practice guideline :: an expert panel's recommendations from a systematic review, graded by strength and certainty (ACC/AHA: Class 1 to 3, evidence A to C; GRADE: strong or conditional)
- "Standard of care": what a careful clinician would ordinarily do, usually the guidelines' first choices
- Guidelines lag new evidence, differ between countries and are written for most people, not every person
| Mark in the trials | Means
| ⭐ first choice | a guideline's first choice for most people
| ✓ guideline | recommended for some (second line, an add-on, particular groups)
| FDA ✓ | every drug in it approved for at least one use
> FDA-approved ≠ approved for this condition: trials often test approved drugs for new uses. The label says what it's approved for
## Cancer
- Standard treatment turns on the cancer's type, stage and markers (genes and proteins in the tumour): NCI's PDQ summaries and NCCN's guidelines set it out case by case
`,
  },
  {
    id: "healthrates",
    title: "Rates and age standardisation",
    emoji: "📊",
    blurb: "Incidence, prevalence and mortality; crude and age-specific rates; age adjustment and the SMR; the sources behind them.",
    reading: [wiki("Incidence (epidemiology)"), wiki("Prevalence"), wiki("Age adjustment"), wiki("Standardized mortality ratio"), { name: "CDC WONDER", url: "https://wonder.cdc.gov/", site: "CDC" }],
    source: String.raw`
# Counting illness: incidence, prevalence, mortality, and fair comparisons by age.
## The basic counts
t: Incidence :: new cases in a period: how fast it's arising (CDC: 6.9 new diabetes diagnoses per 1,000 adults a year, 2017–18)
t: Prevalence :: everyone who has it now: how common it is (about 11% of US adults told they have diabetes, BRFSS 2019)
f: prevalence ≈ incidence × how long it lasts | a bathtub: the tap fills it, recovery and death drain it
t: Mortality rate :: deaths per 100,000 people a year
t: Case fatality :: the share of people with a disease who die of it
## Crude and age-specific
f: crude rate = {deaths // population} × 100,000
- Death rates climb steeply with age, about 8.5% a year in later life (doubling every 8 or so), so an older place has a higher crude rate
plot: exp(0.085x) [0,40] [0,30] | 8.5% more a year: 40 years older, about 30 times the death rate
## Direct age standardisation
f: age-adjusted rate = Σ rate in each age group × the standard population's share in it | US figures use the 2000 US standard population
- It answers: what would each place's rate be with the same ages? So Florida and Utah can be compared fairly
## Indirect standardisation: the SMR
f: SMR = {observed deaths // deaths expected at reference rates for their ages and sexes} | drug users: opioids 10, cocaine 6.1, methamphetamine 6.8
## Between age groups
- The hero's yearly rates: each age group's rate placed at its middle, and log-linear in between (a steady % change a year)
## Where this tab's rates come from
| Source | What | Kind
| CDC WONDER (NCHS) | every US death by cause, age and sex, 2019 | vital statistics
| U.S. Cancer Statistics | every new cancer, and cancer deaths | registries
| NCHS Stats of the States | age-adjusted deaths by state and cause, 2019 | vital statistics
| BRFSS | about 400,000 adults phoned each year: conditions and habits | survey
| NHANES | a sample examined: blood pressure, weight, blood tests, diet | survey with exams
| NHIS | a household survey: smoking and more | survey
> 2019 is used throughout: the last year before COVID-19 changed death rates
`,
  },
  {
    id: "healthlife",
    title: "Life tables and competing risks",
    emoji: "⏳",
    blurb: "From yearly rates to a lifetime: survival, life expectancy, competing risks, multi-state models and healthy life expectancy.",
    reading: [wiki("Life table"), wiki("Life expectancy"), wiki("Survival analysis"), wiki("Health-adjusted life expectancy"), wiki("Markov chain")],
    source: String.raw`
# From yearly risks to a lifetime: survival, life expectancy, competing risks and healthy years.
## A life table
flow: each age's yearly death rate → the chance of dying that year → survivors to the next → years lived
f: q = 1 − e^{−m} | the chance of dying in a year, from the yearly rate m
f: l_{x+1} = l_x × (1 − q_x) | survivors to the next birthday
f: e_x = {Σ years lived after x // l_x} | life expectancy: the years ahead, on today's death rates
- Period life expectancy assumes today's rates hold for the rest of a life; in fact they usually keep falling
- From 2019's US rates: an average woman of 20 can expect about 62.7 more years, a man 57.8
## Competing risks
- A lifetime chance of getting a cancer counts only the years someone is alive, and hasn't had it yet, to get it
f: lifetime risk = Σ over years P(alive and free of it) × P(get it that year)
- So a healthier hero, living longer, can have a **higher** lifetime chance of illnesses of old age, like Alzheimer's
- Without this the sums go wrong: a BRCA carrier's yearly breast cancer rates, added up, would pass 100%
## Getting a condition: a multi-state model
cycle: without diabetes → with diabetes → death (from either)
- Each year: some without it get it (their yearly chance); those with it die 1.8 times as often (ERFC 2011)
- The share with it among survivors at each later age feeds that age's risks: heart disease, stroke, dying of any cause, years with illness
## Healthy life expectancy (HALE)
f: HALE = Σ years alive × (1 − share of health lost to illness that year)
- Illness counted by disability weights (see Burden of disease); the hero's "healthy years"
## Example
- A woman of 40 with diabetes: about 5 fewer years than one without, on these rates
`,
  },
  {
    id: "healthmodel",
    title: "How your hero's risks are built",
    emoji: "🧮",
    blurb: "The recipe behind every × and % in Your hero's health: base rates, centred relative risks, multiplication, and what it can't know.",
    reading: [
      wiki("Risk prediction", "Clinical prediction rule"),
      wiki("QRISK"),
      wiki("Framingham Risk Score"),
      wiki("Mediation (statistics)"),
      { name: "Dwyer-Lindgren et al., Inequalities in life expectancy among US counties, JAMA Internal Medicine 2017", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5543324/", site: "PMC" },
      { name: "Causal Diagrams: Draw Your Assumptions Before Your Conclusions", url: "https://pll.harvard.edu/course/causal-diagrams-draw-your-assumptions-your-conclusions", site: "Harvard" },
    ],
    source: String.raw`
# The recipe behind every × and % in Your hero's health, and its assumptions.
## The recipe
flow: the average person's yearly rate (age, sex; 2019) → × each factor's relative risk against the average → × what's left of the state's ratio once its people's habits are allowed for → + the job's extra accidents → the hero's yearly rate → year by year to 10 years and a lifetime
f: hero's rate = base(age, sex) × Π {RR_i // E[RR_i]} × place left + job
## Centring on the average
- Studies give relative risks against a reference (never smokers, BMI 22.5); the base rate is everyone's average, smokers included
f: E[RR] = Σ share × RR | smoking: 1 + current share × (2.76 − 1) + former share × (1.45 − 1)
- So someone with the population's usual mix comes out at ×1, and a never smoker below it
f: E[RR] = {1 // 9} Σ RR(x_i) | for a smooth factor (blood pressure), over nine equal slices of US adults (NHANES 2017–2020)
- The shares and slices are from survey records (NHIS 2019, NHANES 2017–2020) and NCI's published intake percentiles, not guesses
- Family history is set against none (how common each kind is isn't known well enough here), so it runs a little high
## Multiplying
- Factors are multiplied as if each acted alone, as the well-known risk calculators assume
- In people they overlap (heavier people exercise less; smokers drink more), so the total can overstate
## Not counting twice
- Blood pressure, cholesterol, family history and processed meat were studied for heart disease and stroke: they move dying of any cause only through those deaths
- Weight, exercise, smoking and food already carry what they do through diabetes; getting diabetes is set against someone like the hero
- Weight's heart disease and stroke risk leaves out its part through blood pressure (Lu 2014: 1.19 and 1.06 per 5 kg/m², against 1.27 and 1.18), as blood pressure is counted on its own
- Salt moves only blood pressure (from trials), since the blood pressure entered already includes the salt eaten
- Drugs' death ratios count deaths, not years with illness
- A state's rates already carry how its people live: only what their habits don't explain is added (below)
## Where they live (hidden in the tab for now)
f: explained = Π {E[RR_i] among the state's people // E[RR_i] among all Americans} | each state's smoking, weight, exercise, blood pressure, cholesterol, diabetes, drinking, fruit and vegetables (BRFSS 2019), air and overdoses
f: left = {the state's rate // the country's} ÷ explained | kept between 1 and the state's ratio
- West Virginia's death rate is ×1.30 the country's; its people's habits alone would make it ×1.37, so ×1.00 is left: habits explain all of it
- Mississippi's kidney disease deaths are ×1.68; habits explain ×1.10, so ×1.52 is put down to the place
- Kept between 1 and the state's own ratio: habits can explain none to all of a difference, never more, and never turn it round
- In US counties, smoking, weight, exercise, blood pressure and diabetes explained 74% of the differences in life expectancy (Dwyer-Lindgren 2017)
> Without it, a West Virginian hero who smokes would count smoking twice: in the state's rate and in their own
## Where the numbers come from
| Factor | Study
| Smoking | Thun 2013 (US cohorts, NEJM)
| Weight | Global BMI Mortality Collaboration 2016; PSC 2009; Lu 2014 (apart from its part through blood pressure)
| Blood pressure | Lewington 2002 (61 studies, a million adults)
| Cholesterol | PSC 2007
| Diabetes | ERFC 2010, 2011
| Exercise | Arem 2015
| Alcohol | Zhao 2023 (any cause); Wood 2018 (stroke); Hamajima 2002; Llamosas-Falcón 2023
| Food | Aune 2016, 2017; Micha 2010; Chan 2011; Imamura 2015; Schwingshackl 2017 (whole grains, fruit and vegetables, and diabetes); Li 2024 (meat and diabetes)
| Salt → blood pressure | He 2013 (34 trials) 🧪
| Drugs | Larney 2020; Peacock 2021; Stockings 2019
| Air | Chen and Hoek 2020; Alexeeff 2021
| Genes, family | Kuchenbaecker 2017; CGHFBC 2001; Butterworth 2006; Kiciński 2011; Lloyd-Jones 2004
| Getting diabetes | CDC NDSR 2020; Guh 2009; Smith 2016; Willi 2007
## What it can't know
- Real risks hang on much more: other genes and illnesses, medicines, income, care
- Habits are taken to stay as entered; 2019's death rates to hold
- Relative risks from one population (mostly US and European cohorts) applied to another
> It's a teaching model built the way real calculators are (QRISK, the ACC/AHA pooled cohort equations), not one of them
`,
  },
  {
    id: "healthgenes",
    title: "Genes and family history",
    emoji: "🧬",
    blurb: "Penetrance, BRCA1 and BRCA2, family history's relative risks, and why early studies overstated risk.",
    reading: [wiki("Penetrance"), wiki("BRCA mutation"), wiki("Polygenic score"), wiki("Ascertainment bias", "Ascertainment bias"), wiki("Lynch syndrome")],
    source: String.raw`
# Penetrance, BRCA, and why family history matters.
## Penetrance
t: Penetrance :: the chance that someone carrying a gene variant gets the disease by a given age
| Gene | Breast cancer by 80 | Ovarian cancer by 80
| BRCA1 | 72% | 44%
| BRCA2 | 69% | 17%
| An average woman (US) | about 1 in 8 | about 1 in 90
- From Kuchenbaecker 2017 (JAMA): 9,856 carriers followed forward in time
- Carriers' breast cancer rates peak at about 28 a year per 1,000 (BRCA1, in their 40s) and 31 (BRCA2, 50s)
- The hero model uses the carriers' own yearly rates, not the average person's multiplied
## Ascertainment bias
- Families found because many relatives had cancer overstate penetrance; prospective cohorts and population studies give lower, truer figures
## Family history
| Relatives | Relative risk | Study
| One mother, sister or daughter with breast cancer | 1.8 | CGHFBC 2001
| Two | 2.9 | CGHFBC 2001
| Three or more | 3.9 | CGHFBC 2001
| A parent or sibling with bowel cancer | 2.24 | Butterworth 2006
| A father or brother with prostate cancer | 2.48 (two or more: 4.39) | Kiciński 2011
| A parent with early heart disease | 1.7 (women), 2.0 (men) | Lloyd-Jones 2004
- Family history mixes shared genes with shared homes, food and habits
## One gene, or many
t: Monogenic :: one rare variant with a large effect: BRCA1, BRCA2, Lynch syndrome (bowel and womb cancers)
t: Polygenic risk score :: thousands of common variants, each nudging risk a little, added up
> A test that finds no BRCA variant doesn't erase a strong family history
`,
  },
  {
    id: "healthexposures",
    title: "Measuring habits, food, drugs and air",
    emoji: "🥗",
    blurb: "How exposures are measured: food questionnaires and servings, usual intake, drug use cohorts, air pollution models, and why their risks are uncertain.",
    reading: [{ name: "Why food evidence is hard, with movable examples", url: "/study/foodevidence", site: "this app" }, wiki("Food frequency questionnaire"), wiki("Nutritional epidemiology"), wiki("Particulates"), wiki("Standardized mortality ratio"), { name: "NCI: usual dietary intakes", url: "https://epi.grants.cancer.gov/diet/usualintakes/", site: "NCI" }],
    source: String.raw`
# How exposures are measured, and why their risks are less certain than they look.
## Food
t: Food frequency questionnaire :: "how often did you eat…?" over a year: cheap for big cohorts, rough for each person
t: 24-hour recall :: everything eaten yesterday, asked in detail (NHANES); repeated to estimate usual intake
t: Usual intake :: what someone eats on average over time; the NCI method models it from a few recalls
- Units: a serving of fruit or veg ~80 g; US surveys count cup-equivalents (about two servings each)
| This tab's serving | About
| Fruit or vegetables | 80 g
| Whole grains | 30 g
| Nuts | 28 g (a handful)
| Processed meat | 50 g
| Red meat | 100 g
| Sugary drink | 250 mL
## Why diet risks are uncertain
- People who eat well tend to live well in other ways (healthy-user bias); studies adjust, but only for what they measured
- Eating more of one thing means less of another: the effect depends on the swap
- Error in what's reported usually weakens associations, and sometimes hides them
- Trials of food are few and short; salt is an exception: 34 trials show it raises blood pressure
## Curves, not straight lines
- Fruit and vegetables: most of the benefit by 500 g a day, little more past 800 g
- Whole grains and diabetes: most of the fall by two servings a day
## Drugs
- Studies follow people who use regularly or have a problem with it (often recruited from treatment), against everyone of the same age and sex (the SMR)
- Users also smoke and drink more, so their SMRs include those; and most studied were under 50
- An overdose shows up as an accident on a death certificate, so drug use raises "accidents" by the share of accidental deaths that are poisonings at each age
## Air
t: PM2.5 :: fine particles under 2.5 µm across, from burning (traffic, power, fires); µg per m³ of air, the year's average
- Exposure is modelled: EPA's Downscaler blends monitors with an air-quality model for every county
- US average where people live, 2019: about 8.1; WHO's 2021 guideline: 5
- Each 10 µg/m³ more: ×1.08 deaths from natural causes (Chen and Hoek 2020)
## Salt and blood pressure
f: Δ systolic ≈ 2.4 mmHg per gram of sodium a day | 34 trials: 1.7 g a day less lowered it 4.2 mmHg (5.4 with high blood pressure, 2.4 without)
`,
  },
  {
    id: "healthdalys",
    title: "Burden of disease",
    emoji: "📉",
    blurb: "DALYs: years of life lost, years lived with disability, disability weights, healthy life expectancy, and the state figures.",
    reading: [
      wiki("Disability-adjusted life year"),
      wiki("Years of potential life lost", "Years of potential life lost"),
      wiki("Global Burden of Disease Study"),
      { name: "WHO Global Health Estimates", url: "https://www.who.int/data/gho/data/themes/mortality-and-global-health-estimates", site: "WHO" },
    ],
    source: String.raw`
# DALYs: deaths and illness weighed on one scale, and how this tab counts them.
## The parts
f: DALY = YLL + YLD | one DALY is one year of healthy life lost
f: YLL = deaths × the standard life expectancy at the age of death | a death at 30 counts far more than one at 85
f: YLD = people living with it × its disability weight | from 0 (full health) to 1 (as bad as death)
| Condition | Disability weight, about
| Mild hearing loss | 0.01
| Back pain | 0.02 to 0.3 by severity
| Severe depression | 0.3 to 0.6
- The standard life expectancy is the longest lives anywhere, so every death counts the same years wherever it happens
## The United States, 2019 (WHO)
- About 34,000 DALYs a year per 100,000 people: just over half from dying early, just under half from living with illness
- Heart disease first; then back and neck pain, opioid use disorder, falls and COPD
- Back pain, falls and hearing loss rank high though they rarely kill: DALYs count life with them
## For one person
- This year's DALYs: each cause's DALYs per person at their age, times their relative risk
- Over a lifetime, healthy life expectancy instead: adding one person's DALYs over a whole life misleads (a longer life gathers more years with illness)
## WHO and GBD
- WHO's Global Health Estimates are built mostly from the Global Burden of Disease study (IHME), with WHO's own data
- GBD's risk-factor and state numbers can't be passed on, so this tab works out its own from public US data
## States (hidden in the tab for now)
f: state YLL = US YLL × {state's age-adjusted death rate for the cause // the country's}
f: state YLD = US YLD × {share of the state's adults with the condition // the country's} | BRFSS 2019, age-standardised
- As if each state had the country's ages, so they compare fairly
- Causes with no state figures stay at the country's, so states differ less than they truly do
- West Virginia carries the most (×1.27 the country's), Hawaii the least (×0.87)
`,
  },
  {
    id: "healthcra",
    title: "Risk factors' share of the burden",
    emoji: "🎯",
    blurb: "Comparative risk assessment: population attributable fractions, the healthiest level, mediation, and why shares don't add up.",
    reading: [wiki("Population attributable fraction", "Attributable fraction for the population"), wiki("Global Burden of Disease Study"), { name: "GBD 2021 US Burden of Disease Collaborators, Lancet 2024", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11120204/", site: "PMC" }],
    source: String.raw`
# How much of a disease a risk factor is responsible for.
## The attributable fraction
f: PAF = {p(RR − 1) // 1 + p(RR − 1)} | Levin's formula: a share p exposed, with relative risk RR
- 15% smoke with RR 25 for lung cancer: PAF = ⟦{0.15 × 24 // 1 + 0.15 × 24}⟧ = 78%
f: PAF = 1 − {E[RR at the healthiest level] // E[RR as people are]} | for a factor with many levels (BMI, blood pressure)
## The healthiest level (TMREL)
- The theoretical minimum risk exposure level: never smoked, BMI 22.5, 115 mmHg, 170 mg/dL cholesterol, 300 minutes' exercise a week, no alcohol, 10 servings of fruit and vegetables, 2 g of sodium a day, WHO's 5 µg/m³ of PM2.5
## The burden
f: attributable DALYs = Σ PAF × the DALYs of each disease the factor causes | by disease, age group and sex
- Diseases that are the factor itself count wholly: alcohol use disorder, drug use disorders (overdoses included)
- Salt counts through the blood pressure it adds; sugary drinks through the diabetes they bring
## Rules
- Shares don't add up: one heart attack can be due to smoking, blood pressure and cholesterol together, so the factors' shares can sum past 100%
- Mediation: part of weight's effect works through blood pressure and diabetes
- Only the diseases the hero model has are counted, so this tab's shares are a floor
## This tab's shares of US DALYs (2019)
bars: Weight 9; Smoking 7.9; Drugs 6.1; Blood pressure 5.2; Exercise 3.1; Processed meat 2.3; Diabetes 2.2; Alcohol 2.0; Cholesterol 2.0 | % of all US DALYs
## In a state (hidden in the tab for now)
f: PAF in a state = 1 − {E[RR at the healthiest level] // E[RR as the state's people are]} | its own shares from BRFSS 2019, age-standardised
- Times the state's own DALYs for each disease, so both how many are exposed and how much of the disease there is differ
- Smoking: 10.2% of West Virginia's DALYs, 11.0% of Kentucky's, 7.9% of the country's, 4.9% of Utah's
- Weight: 11.4% of Mississippi's, 6.9% of Colorado's; drugs: 8.7% of West Virginia's, 4.3% of Nebraska's
- Shares go from survey answers to a model's bands: smoking and drinking as said, weight from measured-at-home BMI, high blood pressure and cholesterol as "told by a doctor" moving the average up or down
- Salt, whole grains, nuts, meat and sugary drinks have no state figures, so stay at the country's
## Compared with GBD
- GBD 2021's US study puts high blood pressure, high blood sugar and tobacco first for deaths, and drug use and alcohol first at ages 15–49
`,
  },
  {
    id: "healthsources",
    title: "The data sources",
    emoji: "🗂️",
    blurb: "Every source behind the Health tab: who makes it, what it measures, what kind of evidence it is, and its terms.",
    reading: [
      { name: "The Health tab's methods, decisions and changes", url: "https://github.com/ahdean/dropby/blob/main/docs/health-methods-log.md", site: "GitHub" },
      { name: "CDC WONDER", url: "https://wonder.cdc.gov/", site: "CDC" },
      { name: "Behavioral Risk Factor Surveillance System", url: "https://www.cdc.gov/brfss/", site: "CDC" },
      { name: "U.S. Cancer Statistics", url: "https://www.cdc.gov/united-states-cancer-statistics/", site: "CDC" },
      { name: "openFDA", url: "https://open.fda.gov/", site: "FDA" },
      { name: "ClinicalTrials.gov", url: "https://clinicaltrials.gov/", site: "NIH" },
      { name: "WHO Global Health Estimates", url: "https://www.who.int/data/gho/data/themes/mortality-and-global-health-estimates", site: "WHO" },
    ],
    source: String.raw`
# Every source behind the Health tab, and what kind of evidence it is.
## Records
| Source | By | What | Used for
| CDC WONDER | NCHS (CDC) | every US death by cause, age, sex; 2019 | the average person's death rates
| Stats of the States | NCHS | age-adjusted death rates by state, 16 causes; 2019 | states' deaths
| U.S. Cancer Statistics | CDC and NCI | every new cancer, and cancer deaths, by site, sex, state | cancer rates; states' cancer deaths
| National Diabetes Statistics Report | CDC | new diabetes diagnoses by age, 2017–18 | getting diabetes
| Census of Fatal Occupational Injuries | BLS | work deaths by job | job hazards
## Surveys
| Source | What | Used for
| BRFSS | ~400,000 adults phoned each year | states' long-term conditions and risk factors (smoking, weight, exercise, blood pressure, cholesterol, drinking, fruit and vegetables)
| NHIS | a household survey (2019 records) | how many smoke, and used to, by sex and age
| NHANES | a sample examined (2017–2020 records) | how weight, blood pressure, cholesterol, exercise and drinking are spread
| NSDUH | drug use (SAMHSA) | how many have a drug use disorder
| NCI usual intakes | NHANES diet, modelled | what Americans eat
## Models and estimates
| Source | What | Terms
| WHO Global Health Estimates | DALYs by cause, age, sex, 2019 | non-commercial use, with credit
| EPA Downscaler (CDC Tracking) | PM2.5 by county | public domain
## Trials and drugs
| Source | What
| ClinicalTrials.gov | 76,772 trials with posted results
| openFDA (Drugs@FDA, labels) | FDA approvals, brands, indications; public domain
| Guidelines (ACC/AHA, ADA, GOLD, …) | standard of care, linked one by one
## Studies
- Each relative risk is from a named pooled study, read from its own tables and linked beside the number
## Not used, and why
- GBD's own risk-factor and state figures: they can't be redistributed
- CDC WONDER for states: its web service gives national data only
- Sites that turn away automated downloads aren't scraped
> US federal data are public domain; WHO's estimates are for non-commercial use, which is why the README notes it
`,
  },
];

export const HEALTH_SHEET_IDS = HEALTH_SHEETS.map((s) => s.id);
export const healthSheet = (id: string) => HEALTH_SHEETS.find((s) => s.id === id) ?? null;

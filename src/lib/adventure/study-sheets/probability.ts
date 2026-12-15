import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  probability: String.raw`
# Dice, cards, counting, and updating beliefs with Bayes.
## The rules
f: 0 ≤ P(A) ≤ 1 ;  Σ P(all outcomes) = 1 | something must happen: P(heads) + P(tails) = 1
f: P(not A) = 1 − P(A) | not rolling a 6: 1 − 1/6 = 5/6
f: P(A or B) = P(A) + P(B) − P(A and B) | just add when they can't both happen (mutually exclusive)
f: P(A and B) = P(A) × P(B) | when independent: one doesn't change the other's chance
f: P(A | B) = {P(A and B) // P(B)} | "A given B": the chance of A once B is known
venn: A; B; A only; A and B; B only | P(A or B) counts the overlap once
## Dice and cards
- Two dice: 36 equally likely pairs; a total of **7** in 6 ways → 1/6 (the likeliest total)
bars: 2 1; 3 2; 4 3; 5 4; 6 5; 7 6; 8 5; 9 4; 10 3; 11 2; 12 1 | ways to roll each total with two dice (out of 36)
f: P(heart) = {13 // 52} = {1 // 4} | a deck: 4 suits × 13 ranks
f: P(3 heads in 3 flips) = ½ × ½ × ½ = {1 // 8}
f: P(at least one 6 in 2 rolls) = 1 − ({5 // 6})² = {11 // 36} | "at least one": count the opposite
pic: dice | two dice
## Counting
f: n! = n × (n − 1) × … × 1 | ways to order n things
f: C(n, k) = {n! // k!(n − k)!} | ways to choose k from n, order not mattering: C(4, 2) = 6
f: P(n, k) = {n! // (n − k)!} | ordered choices: 4 × 3 = 12
## Expected value
f: E[X] = Σ x·P(x) | a bet winning $10 with P = 0.2: 0.2 × 10 = $2 per bet on average
t: Law of large numbers :: over many repeats the average settles near the expected value (10 flips: maybe 7 heads; 10,000: very close to half)
t: Gambler's fallacy :: thinking past independent results change the next: after five heads, still 50/50
## The binomial
f: P(k successes) = C(n, k)pᵏ(1 − p)^{n−k} | n fixed independent tries, two outcomes, the same p each time
## The birthday problem
- **23 people**: better than even odds two share a birthday (253 pairs)
f: P(no match) = {365 // 365} × {364 // 365} × … × {343 // 365} ≈ 0.49
## Bayes' theorem
f: P(A | B) = {P(B | A) × P(A) // P(B)} | update a belief (the prior P(A)) with evidence B
`,

  probability2: String.raw`
# Counting, conditional chances, famous puzzles and expected values.
## Counting
f: 5! = 120 | ways to arrange 5 different books
f: C(52, 5) = {52! // 5!·47!} = 2,598,960 | 5-card poker hands (311,875,200 if order mattered)
f: C(10, 5) = 252 ;  P(exactly 5 heads in 10) = 252/1,024 ≈ 25% | the likeliest count, still unlikely
layers: 1; 1 1; 1 2 1; 1 3 3 1; 1 4 6 4 1; 1 5 10 10 5 1 | Pascal's triangle: C(n, k) in row n
## Conditional probability
f: P(A and B) = P(A) × P(B | A) | the multiplication rule: two aces in a row = 4/52 × 3/51 = 1/221
## Base rates
| 100,000 people | Test + | Test −
| Disease (100) | 99 | 1
| No disease (99,900) | 999 | 98,901
f: P(disease | +) = {99 // 99 + 999} ≈ 9% | a 1-in-1,000 disease, a 99% accurate test: most positives are false
## Monty Hall
flow: pick a door (1/3 right) → the host, who knows, opens a goat door → switch: win 2/3 (the other 2/3 has moved onto the last door)
## Expected values and variance
f: E[X + Y] = E[X] + E[Y] | always, even if dependent (linearity): two dice average 7
f: Var(X) = E[X²] − (E[X])² ;  Bernoulli: p(1 − p) | a coin as 1/0: 1/4
f: E[wait] = {1 // p} | geometric: on average 6 rolls for a six
## Continuous variables
- P(exactly one value) = **0**: only ranges have probability, the area under the density curve
f: P(a ≤ X ≤ b) = ∫_a^b f(x) dx
## Randomness is streaky
- In 20 fair flips, a run of 4+ is more likely than not (~3 in 4); made-up "random" sequences have too few long runs (the clustering illusion)
## Markov chains
t: Markov chain :: the next step depends only on where you are now (snakes and ladders; Google's random surfer)
`,

  probability3: String.raw`
# Random variables, the limit laws, random walks, and betting.
## Sums and dependence
f: Var(X + Y) = Var(X) + Var(Y) | for independent variables: variances add, standard deviations don't
f: Cov(X, Y) = E[XY] − E[X]E[Y]
- Zero covariance ≠ independence: X symmetric about 0 and X² are uncorrelated, yet X² is fixed by X
## Bayes
f: P(A | B) = {P(B | A) P(A) // P(B)} | the chance of the cause given the evidence, from the chance of the evidence given the cause
f: posterior ∝ likelihood × prior
## Waiting and arrivals
f: P(no events) = e^{−λ} | a Poisson process: 3 an hour on average → e⁻³ ≈ 5% chance of none
t: Memoryless :: the exponential distribution: having waited doesn't change the expected remaining wait (radioactive nuclei never "age")
f: E = n(1 + {1 // 2} + … + {1 // n}) ≈ n ln n | the coupon collector: a set of 50 stickers takes ~225 packets
## Limit laws
| Law | Says
| Weak law of large numbers | big gaps between the average and the mean get ever less likely
| Strong law | the average converges to the mean with probability 1
| Central limit theorem | sums of many independent variables are close to normal, whatever the parts
f: P(|X − μ| ≥ kσ) ≤ {1 // k²} | Chebyshev: at least 75% within 2σ for any distribution (normal: 95%)
## Random walks
- In 1 and 2 dimensions a random walk returns home with probability 1; in 3 it may not (Pólya: "a drunk man will find his way home, but a drunk bird may get lost forever")
t: Gambler's ruin :: fair bets against a bottomless casino end at zero, with probability 1
## Betting
f: stake = 2p − 1 | the Kelly criterion for an even-money bet won with probability p: grows money fastest; nothing if p ≤ ½
## Benford's law
f: P(first digit d) = log₁₀(1 + {1 // d}) | 1 leads ~30% of the time (log₁₀ 2): auditors spot made-up numbers
bars: 1 30.1; 2 17.6; 3 12.5; 4 9.7; 5 7.9; 6 6.7; 7 5.8; 8 5.1; 9 4.6 | Benford's first-digit percentages
`,

  biostat: String.raw`
# Tests, trials, survival curves, and the numbers behind medicine.
## The 2 × 2 table
| | Disease | No disease
| Test + | a: true positives | b: false positives
| Test − | c: false negatives | d: true negatives
f: sensitivity = {a // a + c} | of the sick, how many test positive: rarely misses a case
f: specificity = {d // b + d} | of the well, how many test negative: rarely raises false alarms
> SnNout: a Sensitive test, Negative, rules out · SpPin: a Specific test, Positive, rules in
f: PPV = {a // a + b} ;  NPV = {d // c + d} | positive and negative predictive values: they change with how common the disease is
- A rare disease (1 in 1,000) and a 99% specific test: about 100 real cases but ~1,000 false positives in 100,000 people: most positives are false (the base-rate effect)
pic: twoByTwo | a two-by-two table
## Risk
f: RRR = 1 − {risk with drug // risk without} | 2% → 1%: a 50% relative risk reduction (headlines' favourite)
f: ARR = 2% − 1% = 1 point ;  NNT = {1 // ARR} = 100 | the number needed to treat for one to benefit (5% cut → NNT 20)
f: OR = {ad // bc} | the odds ratio: 1 means no link; above 1, the outcome is likelier with the exposure
## Survival
t: Kaplan–Meier curve :: the share still event-free over time, stepping down at each event; censored people (who left, or the study ended) are ticks, not events
pic: survival | a Kaplan–Meier survival curve
t: Hazard ratio :: the rate of events in one group over another at any moment: 0.7 = 30% lower
| Model | Outcome | Results as
| Logistic regression | yes/no (sick or well) | odds ratios
| Cox regression (proportional hazards) | time to an event | hazard ratios
| Linear regression | a measurement | differences
## Trials and evidence
- **Intention-to-treat**: analyse by randomised group, whatever was taken: keeps randomisation fair
- **Multiple tests**: 20 tests at 5% with nothing real → ~1 false positive; Bonferroni: use 0.05/20
- **Non-parametric tests** (Mann–Whitney, Wilcoxon): work on ranks: no bell curve assumed, robust to outliers
- **Meta-analysis**: pools many studies; a forest plot shows each as a square and line, the pooled result as a diamond; beware publication bias (funnel plots)
layers: Systematic reviews and meta-analyses; Randomised controlled trials; Cohort studies; Case–control studies; Case series and reports; Expert opinion | the evidence pyramid, strongest at the top
`,

  biostat2: String.raw`
# Study designs, risks and odds, and how trials are run.
## Study designs
| Design | Does | Strength | Weakness
| Cross-sectional | exposure and outcome at one moment | quick: how common things are | can't show which came first
| Case–control | compares cases with controls, looks back | good for rare diseases | reports odds ratios only (researchers set how many cases)
| Cohort | follows exposed and unexposed forward | measures risk directly | slow, costly
| Randomised controlled trial | randomly assigns treatment | balances confounders | costly, sometimes unethical
| Crossover trial | each patient gets both, in random order, with a washout | each their own control: fewer needed | only for stable conditions
## Absolute and relative
f: 4 in 1,000 → 3 in 1,000: ARR = 1 in 1,000 (0.1 points), RRR = 25%, NNT = 1,000 | screening: about 1,000 screened to prevent one death
f: RR = {risk in exposed // risk in unexposed} ;  OR ≈ RR when the outcome is rare
## Running trials
| Feature | Why
| Randomisation (stratified or blocked) | balance groups, especially on key factors in small trials
| Blinding (single, double) | stop expectations biasing results
| Placebo or active control | something to compare with
| Intention-to-treat | the safer main analysis
| Per-protocol | only those who took it as planned: can mislead
| Non-inferiority design | new treatment no worse than the standard by more than a set margin (useful if safer or easier)
| Trial registries | stop unpublished failures disappearing
## Diagnostic tests
t: ROC curve :: sensitivity against 1 − specificity as the cut-off moves; AUC 0.5 = chance, 1.0 = perfect, useful tests ~0.7–0.9
pic: roc | an ROC curve
f: NPV = {true negatives // all negatives} | depends on how common the disease is
## Pooling and comparing
t: Forest plot :: each study's estimate and confidence interval; the diamond is the pooled estimate, its width the uncertainty
t: Publication bias :: positive results are likelier published: skews meta-analyses (funnel plots reveal it)
t: Log-rank test :: compares whole survival curves of two or more groups
`,

  biostat3: String.raw`
# Advanced methods: clustered and missing data, bias, and causes.
## Clustered data
t: Mixed-effects model :: for grouped measurements (repeat visits per patient, patients per hospital): random effects capture the likeness within groups
## Missing data
| Kind | Missingness depends on | Fix
| MCAR (completely at random) | nothing | complete-case analysis is unbiased (but wasteful)
| MAR (at random) | other recorded data | multiple imputation
| MNAR (not at random) | the missing value itself | nothing fully fixes it: sensitivity analysis
flow: fill the gaps several plausible ways → analyse each completed dataset → combine with Rubin's rules | multiple imputation keeps the uncertainty
## Confounding in observational data
t: Propensity score :: each person's chance of treatment given their characteristics; match or weight on it to balance measured confounders
t: E-value :: how strong a hidden confounder would have to be to explain an effect away (VanderWeele and Ding, 2017)
## Biases in time
| Bias | What happens
| Immortal time bias | treated people had to survive long enough to get treated: flatters the treatment
| Lead-time bias | earlier diagnosis lengthens measured survival without delaying death: judge screening on death rates
| Length bias | screening finds slow-growing disease more often
| Overdiagnosis | real disease that would never have harmed (thyroid, prostate): treatment without benefit
## Survival subtleties
t: Competing risks :: another event (death from another cause) prevents the one studied; treating it as censoring overstates risk (use cumulative incidence)
t: Proportional hazards :: Cox's assumption: the hazard ratio is constant over time; surgery risky early but helpful later breaks it
## Agreement and design
t: Bland–Altman plot :: compares two ways of measuring: differences against averages show bias and limits of agreement (correlation can't)
f: limits of agreement = mean difference ± 1.96 SD
t: Adaptive trial :: planned changes as data come in (dropping failing arms): the UK's RECOVERY trial found dexamethasone saved COVID-19 lives
`,
};

export default sheets;

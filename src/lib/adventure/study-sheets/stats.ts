import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  stats: String.raw`
# Averages, spread, chance, and what data can (and can't) tell you.
## Averages
f: mean x̄ = {Σx // n} | add them up, divide by how many: 10, 10, 40 → 60/3 = 20
t: Median :: the middle value in order (the mean of the middle two if n is even): half above, half below
t: Mode :: the value that comes up most often (2, 3, 3, 5, 7 → 3); there may be several, or none
- The **mean** is pulled most by extreme values; the median hardly moves (a billionaire moves into a village)
- 10, 10, 40: mean 20, median 10
## Spread
f: range = biggest − smallest | 3, 9, 4, 12 → 12 − 3 = 9
f: IQR = Q₃ − Q₁ | the interquartile range: the middle 50% (25th to 75th percentile); extremes don't affect it
f: variance σ² = {Σ(x − x̄)² // n} ;  standard deviation σ = √{variance} | how far values typically sit from the mean
- Small SD: bunched together · large SD: spread out · the SD is in the data's units
## The normal distribution
plot: npdf(x) [-3.5,3.5] [0,0.45] | the bell curve: symmetric about the mean
| Within | Share of data
| 1 SD of the mean | 68%
| 2 SD | 95%
| 3 SD | 99.7%
pic: bell | the 68–95–99.7 rule
## Shape
pic: tails | skew: the tail's side names it
- **Right-skewed** (long tail right, like incomes): mean > median · left-skewed: mean < median
## Chance
f: P(event) = {favourable outcomes // all equally likely outcomes} | heads: 1/2 · a 6 on a die: 1/6
f: P(A and B) = P(A) × P(B) | if independent: two coins both heads ½ × ½ = ¼
f: P(A or B) = P(A) + P(B) | if they can't both happen
f: P(not A) = 1 − P(A)
f: E = Σ x·P(x) | expected value: a die: (1 + 2 + … + 6)/6 = 3.5
## Relationships
t: Correlation r :: from −1 (a perfect falling line) through 0 (no straight-line link) to +1 (a perfect rising line)
pic: scatter | a scatter plot of two variables
> Correlation does not imply causation: ice cream sales and sunburns rise together (both caused by sunny weather)
## Samples and tests
t: Representative sample :: fairly reflects the population; a random sample (everyone equally likely to be picked) is best
t: Null hypothesis H₀ :: there's no effect or difference; a test looks for evidence strong enough to reject it
t: p-value :: how likely a result this big would be if H₀ were true; p < 0.05 is often called "statistically significant"
`,

  stats2: String.raw`
# Sampling and bias, z-scores, box plots, and lines through data.
## Sampling
| Method | How
| Simple random | everyone has the same chance
| Stratified | split into groups (age bands), sample from each in proportion
| Systematic | every 10th name on a list
| Cluster | pick whole groups (schools), study all in them
| Convenience | whoever's handy: biased
t: Sampling bias :: who's asked shapes the answer: asking people leaving a gym how often adults exercise
- Other biases: non-response (who won't answer), leading questions, survivorship (only the winners are seen)
## z-scores
f: z = {x − μ // σ} | how many standard deviations above the mean
- z = 2: two SDs above; only ~2.3% of a normal population lie above it · z = −1: one SD below
## Standard deviation by hand
flow: find the mean → each value minus the mean, squared → add them → ÷ n (the variance) → square root
f: 2, 4, 4, 4, 5, 5, 7, 9 → x̄ = 5, Σ(x − x̄)² = 32, σ² = 32/8 = 4, σ = 2
## Box plots and outliers
pic: box | median, quartiles, whiskers, outliers
- The box spans Q₁ to Q₃; the line inside is the median; whiskers reach toward the extremes
f: outlier if x < Q₁ − 1.5·IQR or x > Q₃ + 1.5·IQR | Tukey's rule
## Regression lines
f: ŷ = a + bx ;  b = r·{s_y // s_x} | the least-squares line: makes the sum of squared vertical distances smallest
- It always passes through ⟦(x̄, ȳ)⟧
f: r² = 0.81 ⟹ 81% of y's variation explained (r = ±0.9) | the coefficient of determination
- Don't extrapolate far beyond the data
## Traps
t: Confounding variable :: a third thing that affects both: ice cream and drownings both rise with hot weather
t: Simpson's paradox :: a trend in every group reverses when the groups are combined (Berkeley admissions, 1973)
t: Regression to the mean :: after an extreme result the next tends to be nearer average, because part of any extreme is luck (it makes punishment seem to work and praise backfire)
- Right-skewed (incomes): mean > median
`,

  stats3: String.raw`
# Distributions, tests, resampling and models.
## Distributions
| Distribution | Counts or measures | Mean · variance
| Normal N(μ, σ²) | continuous, symmetric bell: fixed entirely by μ and σ | μ · σ²
| Binomial(n, p) | successes in n tries | np · np(1 − p)
| Poisson(λ) | events in a fixed time (calls in an hour; Bortkiewicz's horse-kick deaths) | λ · λ (equal)
| Exponential(λ) | waiting time between events | 1/λ · 1/λ²
| Uniform(a, b) | equally likely in a range | (a + b)/2
f: P(X = k) = {λᵏe^{−λ} // k!} | the Poisson distribution
## Checking a distribution
t: Q–Q plot :: the data's quantiles against a distribution's: a straight line means they match
## Tests
| Test | For
| z-test | a mean, σ known (or n large)
| t-test (W. S. Gosset, "Student", at Guinness) | comparing means when σ is estimated from the data
| Chi-squared test | counts in categories against what's expected (is a die fair? are two things linked?)
| ANOVA | 3 or more group means at once (many t-tests would raise false positives)
| Correlation test | is r different from 0?
f: χ² = Σ {(O − E)² // E} | observed against expected counts
f: t = {x̄ − μ₀ // s/√{n}}
## Estimating
f: s² = {Σ(x − x̄)² // n − 1} | sample variance: divide by n − 1 (Bessel's correction: the sample's own mean makes the spread a little small)
t: Maximum likelihood :: pick the parameters that make the observed data most probable (R. A. Fisher); for normal data, the MLE of the mean is x̄
t: Bootstrap :: resample the data with replacement many times to see how an estimate varies (Bradley Efron, 1979)
## Many tests
f: 20 tests × 0.05 = 1 expected false positive | when nothing is real
f: Bonferroni: use α/m for each of m tests | 0.05/20 = 0.0025
## Models
t: Logistic regression :: predicts the probability of a yes/no outcome: the log-odds is a straight line in the inputs
f: log{p // 1 − p} = β₀ + β₁x₁ + … ;  p = {1 // 1 + e^{−(β₀ + β₁x)}}
plot: sig(x) [-6,6] [0,1] | the logistic curve: from log-odds to probability
t: Heteroscedasticity :: the errors' spread changes across the range; least squares assumes an even spread, so standard errors can mislead
- Residual plots should look like a shapeless band; a funnel means heteroscedasticity, a curve a missing term
`,
};

export default sheets;

import type { DeckId } from "../wisdom";

const sheets: Partial<Record<DeckId, string>> = {
  worldlit: String.raw`
# Epics and novels from every corner of the world.
## Ancient epics
| Work | From | About
| Epic of Gilgamesh (~4,000 years old) | Mesopotamia (cuneiform on clay) | the king of Uruk loses his friend Enkidu and seeks everlasting life; a great flood
| Iliad, Odyssey (by tradition Homer) | Greece | the Trojan War; Odysseus's ten-year journey home
| Mahabharata | India | one of the longest poems: ~10× the Iliad and Odyssey together; includes the Bhagavad Gita
| One Thousand and One Nights | the Middle East | Scheherazade's cliffhangers keep the king sparing her life
## Medieval and early modern
| Work | Author | Year
| The Tale of Genji (often called the first novel) | Murasaki Shikibu, Japan's Heian court | c. 1010
| Masnavi | Rumi (Persian Sufi mystic) | 1200s
| Divine Comedy: Hell, Purgatory, Paradise | Dante (in Italian, not Latin: made Italian literary) | early 1300s
| Journey to the West (the Monkey King) | Wu Cheng'en, China: a monk's pilgrimage to India for scriptures | 1500s
## Novels of the modern world
| Novel | Author | Country | Year
| Les Misérables (Jean Valjean, Javert) | Victor Hugo | France | 1862
| The Metamorphosis (Gregor Samsa wakes as an insect: "Kafkaesque") | Franz Kafka | Czech lands (in German) | 1915
| The Stranger ("Today, Mother died."; Meursault) | Albert Camus | France/Algeria | 1942
| The Little Prince ("What is essential is invisible to the eye") | Antoine de Saint-Exupéry | France | 1943
| Things Fall Apart (Okonkwo; colonial rule) | Chinua Achebe | Nigeria | 1958
| One Hundred Years of Solitude (the Buendías of Macondo) | Gabriel García Márquez | Colombia | 1967
| Midnight's Children (Booker; "Booker of Bookers") | Salman Rushdie | India/UK | 1981
| Beloved (Pulitzer; Nobel 1993) | Toni Morrison | US | 1987
## Persian poets
- **Rumi** (Masnavi), **Hafez** (ghazals), **Omar Khayyam** (the Rubáiyát), **Ferdowsi** (the Shahnameh)
## Through time
line: c._2100_BC Gilgamesh; c._750_BC Homer; c._400_BC Mahabharata takes shape; c._1010 The Tale of Genji; 1320 Dante's Divine Comedy; 1592 Journey to the West; 1862 Les Misérables; 1915 The Metamorphosis; 1958 Things Fall Apart; 1967 One Hundred Years of Solitude; 1987 Beloved
`,

  worldlit2: String.raw`
# Great books, poets and storytellers from every continent.
## Europe
| Writer | Country | Known for
| Miguel de Cervantes | Spain | Don Quixote (1605, 1615): often called the first modern novel
| J. W. von Goethe | Germany | Faust: a scholar's pact with the devil Mephistopheles (finished 1832)
| Anton Chekhov | Russia | short stories ("The Lady with the Dog"); a doctor: "Medicine is my lawful wife, and literature my mistress"
## Asia
| Writer or work | Country | Known for
| Dream of the Red Chamber | China | Cao Xueqin, 1700s: a great family's decline (one of the four classic novels)
| Rabindranath Tagore | India (Bengal) | first non-European Nobel laureate (1913); wrote India's and Bangladesh's anthems
| Haruki Murakami | Japan | Norwegian Wood, Kafka on the Shore
| Shahnameh ("Book of Kings") | Iran | Ferdowsi, ~1010, ~50,000 couplets: the national epic
## Africa and the Arab world
| Writer or work | Country | Known for
| Naguib Mahfouz | Egypt | The Cairo Trilogy; first Arabic-language Nobel (1988)
| Epic of Sundiata | Mali | the founder of the Mali Empire, handed down by griots
| Ngũgĩ wa Thiong'o | Kenya | switched to writing in Gĩkũyũ: "decolonise the mind"
| Wole Soyinka | Nigeria | plays; Africa's first Nobel in Literature (1986)
## The Americas
| Writer | Country | Known for
| Jorge Luis Borges | Argentina | labyrinths, mirrors, "The Library of Babel" (every possible book)
| Pablo Neruda | Chile | Twenty Love Poems and a Song of Despair; Nobel 1971
| Gabriel García Márquez | Colombia | magic realism; Nobel 1982
## The four great classical novels of China
- Romance of the Three Kingdoms · Water Margin · Journey to the West · Dream of the Red Chamber
`,

  worldlit3: String.raw`
# Literary traditions, classics in depth, and recent Nobel laureates.
## Epics and traditions
| Work | From | Story
| Ramayana | India | Prince Rama, helped by Hanuman, rescues Sita from the demon king Ravana; Diwali celebrates his homecoming
| Kalevala | Finland | folk songs gathered by Elias Lönnrot (1835); Tolkien drew on it
| The Canterbury Tales | England | Chaucer (late 1300s, Middle English): pilgrims telling tales on the way to Thomas Becket's shrine
| The Pillow Book | Japan | Sei Shōnagon (~1000): lists and sharp observations; rival of Murasaki Shikibu
- **Hafez**: Persian ghazals; Iranians open his book at random for guidance; crowds visit his tomb in Shiraz
## Classics in depth
- **Anna Karenina** (Tolstoy, 1878): ends with Anna under a train; alongside runs Levin's search for meaning
- **Invisible Cities** (Italo Calvino, 1972): Marco Polo describes 55 imaginary cities to Kublai Khan
- **Things Fall Apart** takes its title from Yeats's "The Second Coming": "Things fall apart; the centre cannot hold"
## Movements
- **The Latin American Boom** (1960s): García Márquez, Julio Cortázar, Mario Vargas Llosa (Nobel 2010), Carlos Fuentes
- Postcolonial writing: Achebe, Rushdie, Ngũgĩ, Derek Walcott
## Recent Nobel laureates in Literature
| Year | Laureate | Country | Works
| 2006 | Orhan Pamuk | Turkey | My Name Is Red (Istanbul)
| 2010 | Mario Vargas Llosa | Peru | The Feast of the Goat
| 2016 | Bob Dylan | US | songs
| 2017 | Kazuo Ishiguro | UK/Japan | The Remains of the Day
| 2018 | Olga Tokarczuk | Poland | Flights; Drive Your Plow Over the Bones of the Dead
| 2021 | Abdulrazak Gurnah | Tanzania/UK | Paradise
| 2024 | Han Kang | South Korea | The Vegetarian; Human Acts
`,

  inference: String.raw`
# Confidence intervals, hypothesis tests, errors and experiments.
## Estimating
f: SE = {σ // √{n}} | the standard error of a mean: how much it varies from sample to sample; 4× the sample halves it
f: x̄ ± 1.96·SE | a 95% confidence interval: the method captures the true value in 95% of samples
t: Central limit theorem :: averages of large samples are roughly normal whatever the data's shape: why the bell curve is everywhere
plot: npdf(x); npdf(x/0.5)/0.5 [-4,4] [0,0.85] | sample means bunch tighter as n grows (here 4× the sample: half the spread)
## Testing
flow: state H₀ (no effect) and H₁ → choose α (often 0.05) → collect data → compute the test statistic and p → p < α: reject H₀
| | H₀ true | H₀ false
| Reject H₀ | Type I error (false alarm): chance α | correct: power 1 − β
| Keep H₀ | correct | Type II error (missed effect): chance β
- **Power**: the chance of finding a real effect: bigger samples and effects give more; 80% is a common target
- If a 95% CI for a difference includes **0**, it's not significant at 5%
## Relationships
f: ŷ = a + bx | linear regression by least squares: the smallest squared vertical distances
t: R² :: the share of variation explained: 0.9 → 90%
t: Correlation r :: always between −1 and +1
## Experiments
| Feature | Why
| Random assignment | balances groups on everything, so differences show cause and effect
| Placebo | a dummy (sugar pill): people feel better anyway (the placebo effect)
| Double-blind | neither patients nor researchers know who gets what
| Control group | something to compare with
## Pitfalls
- **Self-selection bias**: volunteers have stronger opinions or more time
- **P-hacking**: trying many analyses until one is "significant"; pre-registration prevents it
`,

  inference2: String.raw`
# Tests, power, effect sizes, and designing studies well.
## What a p-value is (and isn't)
f: p = P(data at least this extreme | H₀ true) | not the chance the hypothesis is true: a very common misreading
- A 95% confidence interval: the **method** captures the truth 95% of the time; any one interval either does or doesn't
## One or two tails
| Test | α in | Use when
| Two-sided | both tails (2.5% each) | either direction matters
| One-sided | one tail (5%) | only one direction matters: finds smaller effects that way, blind to the other
## Errors and power
f: α = P(Type I) ;  β = P(Type II) ;  power = 1 − β
| More power from | Because
| Bigger sample | smaller standard error
| Bigger effect | easier to see
| Larger α | easier to reject (more false alarms)
| Less noise | blocking, pairing, better measures
## Effect size
f: d = {x̄₁ − x̄₂ // s} | Cohen's d: 0.2 small, 0.5 medium, 0.8 large
- With a huge sample a trivial effect can be "significant": the effect size says whether it matters
## Designs
| Design | Idea
| Paired t-test | the same people before and after: removes between-person differences: more power
| Blocking | group similar units (fields) and randomise within each
| Factorial | several factors at once, and their interactions (fertiliser × water)
| Sequential with interim looks | stricter thresholds at each look
- Stopping the moment p dips below 0.05 inflates false positives (p wanders as data arrive)
## The replication crisis
- 2015: repeating 100 psychology studies gave significant results in only ~36%
- Fixes: **pre-registration** (the plan published before data), larger samples, open data, replication
`,

  inference3: String.raw`
# Bayesian thinking, likelihood, resampling, and cause and effect.
## Bayesian inference
f: posterior ∝ likelihood × prior | start with beliefs, weight each possibility by how well it explains the data
f: Beta(a, b) prior + h heads, t tails → Beta(a + h, b + t) | a conjugate prior: the posterior stays in the same family
t: Credible interval :: a 95% probability the value lies in it, given the data and prior (what people think a confidence interval means)
t: MCMC :: Markov chain Monte Carlo: samples a complicated posterior (Metropolis, 1953): made big Bayesian models practical
## Likelihood
f: Λ = −2 ln {L₀ // L₁} ~ χ² | the likelihood-ratio test of nested models (Wilks' theorem)
f: AIC = 2k − 2 ln L | choose models balancing fit against complexity: lower is better (each parameter costs)
## Resampling
t: Permutation test :: shuffle the group labels many times; the p-value is how often a shuffle is as extreme (Fisher, 1930s)
t: Bootstrap :: resample the data with replacement to see an estimate's spread
## Many tests
| Method | Controls | Use
| Bonferroni | the chance of any false positive | a few tests
| Benjamini–Hochberg (1995) | the false discovery rate: the share of discoveries that are false | thousands (genetics)
- **The garden of forking paths** (Gelman and Loken): choices made after seeing the data inflate false positives, even without deliberate p-hacking
## Cause and effect
| Method | Idea | E.g.
| Randomised trial | randomisation balances all confounders, known and unknown | |
| Instrumental variable | something shifting the treatment but affecting the outcome only through it | distance to a hospital
| Difference-in-differences | compare the change in a treated group with the change in an untreated one | Card and Krueger: New Jersey's minimum wage vs Pennsylvania (1994)
| Regression discontinuity | compare just either side of a cut-off | test-score thresholds
`,
};

export default sheets;

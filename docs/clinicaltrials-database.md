# The ClinicalTrials.gov database

Every interventional study with posted results on ClinicalTrials.gov (75,618 studies, retrieved 20 December 2026), except trials run only in China (1,154, left out: see 13 below), from the cache `scripts/trials.py` downloads, turned into one SQLite database by `scripts/trials_db.py`. The Health tab's trial plots come from the same cache.

**Download** (kept in this repository, in `data/clinicaltrials/`; the full edition by Git LFS):

| File | What's in it | Size |
|---|---|---|
| [`clinicaltrials-full.sqlite.xz`](https://media.githubusercontent.com/media/ahdean/dropby/main/data/clinicaltrials/clinicaltrials-full.sqlite.xz) | Everything: every posted outcome, number, analysis, arm, intervention and adverse-event group, as posted, plus the tab's own tables | 208 MB (2.1 GB unpacked) |
| [`clinicaltrials-tab.sqlite.xz`](https://github.com/ahdean/dropby/raw/main/data/clinicaltrials/clinicaltrials-tab.sqlite.xz) | The light edition: studies, their conditions, the tab's condition areas, and every comparison the tab can plot (`effects`) | 16 MB (104 MB unpacked) |

Unpack with `xz -d <file>` (or 7-Zip on Windows; The Unarchiver on a Mac), then open the `.sqlite` file in [DB Browser for SQLite](https://sqlitebrowser.org/) (free; File → Open Database, then "Execute SQL"), Python's `sqlite3`, or any SQL tool. The checksums are in `data/clinicaltrials/SHA256SUMS`. A clone without Git LFS gets a small pointer file in place of the full edition: use the link above, or `git lfs pull`.

To rebuild it: `python3 scripts/trials.py <cache> public` (downloads into `<cache>` if it's empty), then `python3 scripts/trials_db.py <cache> clinicaltrials-full.sqlite`.

Data from ClinicalTrials.gov, a service of the U.S. National Library of Medicine. NLM asks to be credited and to say when the data was retrieved.

Every method, derived number and assumption behind the Health tab, and every change to them, is in [health-methods-log.md](health-methods-log.md).

## Two kinds of table

**As posted.** These are reshaped from ClinicalTrials.gov's records, with nothing worked out. Every value is the text the record has; columns ending `_num` are the same text read as a number (empty where it isn't one, such as "NA").

| Table | Rows | One row is |
|---|---|---|
| `studies` | 75,618 | a study: title, acronym, status, dates (as posted, some year-month only), lead sponsor and its class, phases (joined with `/`), allocation (RANDOMIZED, NON_RANDOMIZED), intervention model (CROSSOVER, PARALLEL…), purpose, masking, enrollment |
| `conditions` | 134,060 | a condition the study lists, as its sponsor wrote it |
| `condition_mesh` | 614,978 | a MeSH term ClinicalTrials.gov derived for its conditions (`kind` `mesh`), or one of their MeSH ancestors (`ancestor`) |
| `arms` | 171,790 | an arm: label, type (EXPERIMENTAL, PLACEBO_COMPARATOR, ACTIVE_COMPARATOR, NO_INTERVENTION, SHAM_COMPARATOR…), description, its interventions (joined with ` \| `) |
| `interventions` | 172,055 | an intervention: type, name, description, its arms and other names |
| `intervention_mesh` | 531,134 | a MeSH term for its interventions, or an ancestor |
| `outcomes` | 634,714 | an outcome measure with results: `outcome_id` is the NCT number and its place in the posted list (`NCT01234567-3`); type (PRIMARY, SECONDARY…), title, description, population, `param_type` (COUNT_OF_PARTICIPANTS, MEAN, LEAST_SQUARES_MEAN, MEDIAN, NUMBER…), `dispersion_type`, unit, time frame |
| `outcome_groups` | 1,532,716 | a group an outcome's results are given for (OG000…): title, description |
| `outcome_denoms` | 1,557,534 | how many were analysed in a group (units: participants, or eyes, lesions…) |
| `measurements` | 4,804,944 | a posted number: one per class, category and group, with its spread or limits and any comment |
| `analyses` | 315,063 | a statistical analysis the trial posted: groups compared, method, estimate (`param_type`: Odds Ratio, Hazard Ratio, Mean Difference…), its interval, p-value, and any non-inferiority test |
| `event_groups` | 194,746 | an adverse-event group (EG000…): people with any serious adverse event, any other adverse event, and deaths from any cause, each out of those at risk |

**Worked out here.** These are what the Health tab uses.

| Table | Rows | One row is |
|---|---|---|
| `study_areas` | 65,202 | a study on one of the tab's 121 conditions |
| `effects` | 233,013 | a comparison of two groups the tab can plot: `shape` is `counted` (people with an outcome in each group; 165,168), `measured` (a mean or median in each group; 36,533) or `reported` (the trial's own ratio; 31,312) |

The `notes` table says all of this inside the file; `meta` has the source, the query, the fields fetched and the date.

## Every transformation

1. **Reshaping.** ClinicalTrials.gov sends each study as a nested record; each list in it becomes a table, one row an item, linked by `nct_id` (and `outcome_id`). Lists inside a row (phases, an arm's interventions, an analysis's groups) are joined into one text.
2. **Numbers read from text.** Values stay as posted; the `_num` columns read them as numbers ("1,234" → 1234; "9.50" → 9.5; "NA" and "<0.001" → empty).
3. **Two downloads joined.** The intervention model (crossover or not) and the MeSH ancestors of conditions and interventions come from a second download of the same studies, joined by NCT number.
4. **Condition areas** (`study_areas`). A study's MeSH terms and their ancestors (else its written conditions) are matched to each of the tab's 121 conditions' terms (`scripts/trials.py` `conditions_of`). A study can be on several; 25,083 are on none.
5. **Which group is compared with which** (`effects`). This is worked out from each arm's type and title:
   - one placebo, sham or no-treatment group is the comparison for every other group;
   - with two groups and one active comparator, that one is the comparison;
   - otherwise two groups are taken "as listed" (`comparator` `unclear`, never plotted).

   "Total" columns are left out. `comparator` is `placebo` (placebo or sham), `none` (no treatment, usual or standard care, wait list), `active`, or `unclear`.
6. **What the treatment was** (`treatment`). This is the group's arm's interventions, by their MeSH names where they have them, else cleaned names (doses, forms and codes taken off). Placebos are left out, and several treatments are joined with " + ".
7. **What an outcome is about** (`outcome_kind`): death, harm, benefit or event, from words in its title.
8. **Counted outcomes** (`shape` `counted`). Only outcomes with one class and one category are used.
   - `t_events`, `c_events`: from COUNT_OF_PARTICIPANTS, or a NUMBER in units of participants, as posted (`counts_from` `count`; 50,115).
   - Or from a percentage or proportion of participants times the group's denominator, rounded (`percentage or proportion`; 28,076). These are kept only if the rounding is within 6%.
   - Kaplan–Meier and other estimated percentages are not turned into counts.
   - Serious adverse events and deaths come from `event_groups` as posted (`event groups`; 86,977).
9. **Measured outcomes** (`shape` `measured`). These are main (primary) outcomes only, up to four a study.
   - `t_value`, `c_value`: the posted MEAN, LEAST_SQUARES_MEAN or MEDIAN, **exactly as posted, in the posted unit**.
   - `t_se`, `c_se`: worked out here from the posted spread: a standard deviation ÷ √(people), a standard error as posted, or a confidence interval's width ÷ (2 × its z). There are none for medians.
   - `family`: the measure many trials share, from the title and unit (HbA1c, systolic and diastolic blood pressure, weight, LDL cholesterol, FEV1, fasting glucose, MADRS, HAM-D, PANSS, ADAS-Cog).
   - `family_factor_not_applied`: where a trial used another unit than its family's (922: HbA1c in mmol/mol, LDL or glucose in mmol/L, FEV1 in litres, weight in pounds), the factor that *would* convert it, for reference only. Values are never converted; the tab charts these trials apart, in their own unit.
   - `change_from_start`: 1 if the title says change, reduction, increase, improvement or "from baseline". The tab also treats a negative value as a change.
10. **The trial's own mean difference** (`diff`, `diff_lo`, `diff_hi`). This is the posted analysis for exactly these two groups whose estimate is a mean, least-squares mean or adjusted mean difference, with its two-sided interval, **exactly as posted**.
    - `diff_level` (541): the interval's level when it isn't 95%, kept as posted.
    - `diff_posted_reversed` 1 (954): the trial posted it as comparison minus treatment (its sign is the opposite of the two groups' own difference). It is kept as posted; the tab negates it only inside pooled estimates.
11. **Reported ratios** (`shape` `reported`). The trial's posted odds, risk, hazard or rate ratio and interval for two groups, exactly as posted (`ratio_level` is the interval's level). Which group was the reference isn't always clear from the record.
12. **Rounding.** Posted values are never rounded. Standard errors worked out here are kept to 3 significant figures. The as-posted tables keep the posted text.
13. **Trials run only in China are left out** (`scripts/trials.py` `from_china`; Hong Kong and Macau included, Taiwan not): 1,085 whose every site is there, 41 that list no sites and whose sponsor or investigator works there, and 28 whose title says their people are Chinese. Trials with sites elsewhere too are kept (about 1,860), because ClinicalTrials.gov doesn't post results by country.

**Worked out in the browser, not stored** (`src/lib/health/trials.ts`):
- odds ratios from the counts, with Woolf's 95% interval (½ added to every cell only when one is 0, for that trial's own row);
- risk ratios, risk differences and numbers needed to treat;
- mean differences from the groups' values and standard errors where the trial posted none;
- several doses against one comparison group combined, weighted by people;
- standard errors from posted intervals at their own level (90%, 95%, 99%), for pooling only: posted intervals are shown as posted;
- all pooling: deaths and serious side effects by Mantel–Haenszel without zero corrections (Robins–Breslow–Greenland interval), with the random-effects estimate beside it; measurements by random effects (REML τ², Hartung–Knapp–Sidik–Jonkman interval with three trials or more, and a prediction interval). Placebo and no-treatment comparisons are pooled apart.

## Some queries to start with

```sql
-- Trials of a drug against placebo, with deaths in each group
SELECT e.nct_id, s.brief_title, e.t_events, e.t_total, e.c_events, e.c_total
  FROM effects e JOIN studies s USING (nct_id)
 WHERE e.treatment = 'semaglutide' AND e.comparator = 'placebo' AND e.outcome_list = 'deaths';

-- Every posted number for one study's outcomes
SELECT o.title, g.title AS grp, m.value, m.spread, o.unit
  FROM outcomes o
  JOIN measurements m USING (outcome_id)
  JOIN outcome_groups g ON g.outcome_id = o.outcome_id AND g.group_id = m.group_id
 WHERE o.nct_id = 'NCT01720446';

-- The hazard ratios trials posted, for one condition area
SELECT a.param_value, a.ci_lower, a.ci_upper, o.title, o.nct_id
  FROM analyses a JOIN outcomes o USING (outcome_id) JOIN study_areas sa ON sa.nct_id = o.nct_id
 WHERE sa.area = 'heart-failure' AND a.param_type LIKE 'Hazard Ratio%';
```

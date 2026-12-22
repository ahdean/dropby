/**
 * Burden of disease: healthy years of life lost (disability-adjusted life years, DALYs), for the United States and for the
 * hero. A DALY is a year of healthy life lost: years of life lost to dying early (YLL: each death counts the years a person
 * of that age could still expect to live, against a standard of the longest lives anywhere) plus years lived with disability
 * (YLD: each year with a condition, weighted by how much it takes from health: about 0.01 for mild hearing loss, 0.3–0.6
 * for severe depression).
 *
 * The United States' DALYs by cause, age and sex are WHO's Global Health Estimates for 2019 (public/health/burden.json, made
 * by scripts/health-baselines.py; WHO's estimates are for non-commercial use, with credit). For the hero: this year's DALYs,
 * each cause's DALYs a year per person at their age raised or lowered by their relative risk for it (risk.ts); and, over
 * the rest of their life, healthy life expectancy (years alive less years lived with disability), since adding up one
 * person's DALYs over a lifetime misleads (a longer life gathers more years of illness and still ends in years lost). What
 * a habit costs is the healthy years they'd gain with it changed to a healthy one and everything else the same.
 */
import { AIR_GUIDELINE, AVERAGE_WORKER, JOBS, ONSET_OUTCOME, OUTCOMES, SODIUM_GUIDELINE, US_SODIUM, baseRate, diabetesShare, effects, heroRate, saltSlope, typicalHero, withSodium, type Baseline, type HeroHealth, type Sex } from "./risk";

export interface BurdenCause {
  /** WHO's cause code (0: all causes). */
  code: number;
  name: string;
  /** Its depth on WHO's list: 0 the three big groups, 1 their parts, 2 causes, 3 parts of causes. */
  level: number;
  /** No causes under it. */
  leaf: boolean;
  /** Thousands of DALYs and of YLDs a year, by age group (the burden's `ages`), for women and men. */
  daly: Record<Sex, number[]>;
  yld: Record<Sex, number[]>;
}

export interface Burden {
  source: string;
  year: number;
  ages: [number, number][];
  /** Thousands of people, by age group. */
  population: Record<Sex, number[]>;
  causes: BurdenCause[];
}

let burdenPromise: Promise<Burden | null> | null = null;
export function loadBurden(): Promise<Burden | null> {
  burdenPromise ??= fetch("/health/burden.json")
    .then((r) => (r.ok ? (r.json() as Promise<Burden>) : null))
    .catch(() => {
      burdenPromise = null;
      return null;
    });
  return burdenPromise;
}

/** Plain names for WHO's causes, where theirs are technical. */
const PLAIN: Record<number, string> = {
  1130: "Coronary heart disease",
  1140: "Stroke",
  1180: "COPD",
  680: "Lung cancer",
  650: "Bowel cancer",
  950: "Alzheimer's and dementia",
  1380: "Back and neck pain",
  871: "Opioid use disorder",
  1550: "Falls",
  1530: "Road injuries",
  1610: "Suicide and self-harm",
  1620: "Violence",
  1080: "Hearing loss",
  1390: "Other musculoskeletal",
  1160: "Other circulatory diseases",
  1010: "Other neurological",
  814: "Other endocrine, blood and immune",
  1250: "Other digestive diseases",
  370: "Other infections",
  1590: "Other accidents",
  1230: "Cirrhosis of the liver",
  1120: "High blood pressure (heart disease)",
  390: "Pneumonia and chest infections",
  831: "Major depression",
  880: "Anxiety",
  900: "Autism",
  1500: "Losing all one's teeth",
  1000: "Headache (not migraine)",
  1270: "Kidney disease",
};
export const causeName = (c: Pick<BurdenCause, "code" | "name">) => PLAIN[c.code] ?? c.name;

export type Who = "all" | Sex;

export interface CauseBurden {
  cause: BurdenCause;
  /** DALYs, YLLs and YLDs a year per 100,000 people. */
  daly: number;
  yll: number;
  yld: number;
}

/** The United States' burden by cause (the most detailed causes), for everyone or one sex, all ages or one age group, per 100,000 people, biggest first. */
export function usBurden(b: Burden, who: Who = "all", age: number | "all" = "all"): CauseBurden[] {
  const sexes: Sex[] = who === "all" ? ["F", "M"] : [who];
  const ages = age === "all" ? b.ages.map((_, i) => i) : [age];
  const sum = (by: Record<Sex, number[]>) => sexes.reduce((s, x) => s + ages.reduce((t, i) => t + (by[x][i] ?? 0), 0), 0);
  const people = sum(b.population);
  return b.causes
    .filter((c) => c.leaf && c.code !== 0)
    .map((cause) => {
      const daly = (1e5 * sum(cause.daly)) / people;
      const yld = Math.min(daly, (1e5 * sum(cause.yld)) / people);
      return { cause, daly, yld, yll: daly - yld };
    })
    .filter((c) => c.daly > 0)
    .sort((a, b2) => b2.daly - a.daly);
}


/** The hero's risk outcomes, as WHO's causes. */
export const OUTCOME_CAUSE: Record<string, number> = {
  ihd: 1130,
  stroke: 1140,
  copd: 1180,
  lung: 680,
  breast: 700,
  colorectal: 650,
  prostate: 740,
  pancreas: 670,
  ovary: 730,
  melanoma: 691,
  diabetes: 800,
  alzheimer: 950,
  kidney: 1270,
  liver: 1230,
  accidents: 1520,
  suicide: 1610,
};

export interface HeroBurden {
  /** Healthy years lost this year (DALYs), all causes, for the hero and the average person of the same age and sex. */
  total: number;
  average: number;
  /** By cause: the hero's risk outcomes (their relative risk applied), then everything else (as for the average person); biggest first. */
  byCause: { id: string; name: string; hero: number; average: number; yld: number }[];
}

/** WHO's leaf causes that sit under none of the hero's outcomes (their burden is "everything else"). */
function otherCauses(b: Burden, covered: Set<number>): BurdenCause[] {
  return b.causes.filter((c) => c.leaf && c.code !== 0 && !covered.has(c.code) && ![...covered].some((k) => isUnder(b, c.code, k)));
}

/** The hero's healthy years lost this year (DALYs), by cause: each cause's DALYs a year per person at their age and sex,
 * times their relative risk for it. (DALYs measure a year's burden; over a lifetime, see healthyLife.) */
export function heroBurden(base: Baseline, b: Burden, h: HeroHealth, age = h.age + 0.5): HeroBurden {
  const byCode = new Map(b.causes.map((c) => [c.code, c]));
  const modelled = OUTCOMES.filter((o) => OUTCOME_CAUSE[o.id] && (!o.sex || o.sex === h.sex));
  const rows = modelled.map((o) => {
    const cause = byCode.get(OUTCOME_CAUSE[o.id])!;
    const avg = rateOf(b, cause, "daly", h.sex, age);
    const yld = rateOf(b, cause, "yld", h.sex, age);
    const rr = heroRate(base, o, h, age).rr;
    const yldHero = yld * yldRR(base, o, h, age, rr);
    return { id: o.id, name: o.name, hero: (avg - yld) * rr + yldHero, average: avg, yld: yldHero };
  });
  const others = otherCauses(b, new Set(modelled.map((o) => OUTCOME_CAUSE[o.id])));
  const other = others.reduce((s, c) => s + rateOf(b, c, "daly", h.sex, age), 0);
  const otherYld = others.reduce((s, c) => s + rateOf(b, c, "yld", h.sex, age), 0);
  const byCause = [...rows, { id: "other", name: "Everything else", hero: other, average: other, yld: otherYld }].sort((x, y) => y.hero - x.hero);
  return { total: byCause.reduce((t, r) => t + r.hero, 0), average: byCause.reduce((t, r) => t + r.average, 0), byCause };
}

/** The hero's relative risk for a cause's years lived with illness: their relative risk for dying of it (or getting it), less
 * drugs', whose studies counted deaths (overdoses and their kin), not injuries or illness lived with. */
function yldRR(base: Baseline, o: (typeof OUTCOMES)[number], h: HeroHealth, age: number, rr = heroRate(base, o, h, age).rr): number {
  const drugs = effects(o, h, age).find((e) => e.factor === "Drugs")?.rr ?? 1;
  return rr / drugs;
}

/** A cause's DALYs (or YLDs) a year per person at an age, for a sex. */
function rateOf(b: Burden, cause: BurdenCause, what: "daly" | "yld", sex: Sex, age: number): number {
  const i = b.ages.findIndex(([lo, hi]) => age >= lo && age < hi);
  const k = i < 0 ? b.ages.length - 1 : i;
  const pop = b.population[sex][k];
  return pop > 0 ? Math.min(cause.daly[sex][k], cause[what][sex][k]) / pop : 0;
}

export interface HealthyLife {
  /** Years of life left, and how many of them in full health (healthy life expectancy, HALE: each year counted less the share of health lost to illness and disability that year). */
  life: number;
  healthy: number;
}

/** The hero's healthy life expectancy: each year they're likely to be alive, less the years lived with disability per person
 * at that age (their relative risks applied to the causes they have one for; drugs' only to dying, since their studies
 * counted deaths, and living with a drug use disorder itself isn't counted, so a user's healthy years are overstated). */
export function healthyLife(base: Baseline, b: Burden, h: HeroHealth, average = false): HealthyLife {
  const all = OUTCOMES.find((o) => o.id === "all")!;
  const byCode = new Map(b.causes.map((c) => [c.code, c]));
  const modelled = OUTCOMES.filter((o) => OUTCOME_CAUSE[o.id] && (!o.sex || o.sex === h.sex));
  const others = otherCauses(b, new Set(modelled.map((o) => OUTCOME_CAUSE[o.id])));
  let alive = 1;
  let life = 0;
  let healthy = 0;
  for (let a = h.age; a < 110; a++) {
    const age = a + 0.5;
    const death = average ? baseRate(base, all, h.sex, age) : heroRate(base, all, h, age).rate;
    const lived = alive * (1 + Math.exp(-death)) / 2;
    let yld = others.reduce((s, c) => s + rateOf(b, c, "yld", h.sex, age), 0);
    for (const o of modelled) yld += rateOf(b, byCode.get(OUTCOME_CAUSE[o.id])!, "yld", h.sex, age) * (average ? 1 : yldRR(base, o, h, age));
    life += lived;
    healthy += lived * Math.max(0, 1 - yld);
    alive *= Math.exp(-death);
  }
  return { life, healthy };
}

export interface HabitCost {
  factor: string;
  /** What it would be changed to. */
  instead: string;
  /** Healthy years and years of life the hero would gain with it changed. */
  healthy: number;
  years: number;
}

/** What each of the hero's habits and conditions costs them: the healthy years (and years of life) they'd gain with it changed to a healthy one, everything else the same. */
export function habitCosts(base: Baseline, b: Burden, h: HeroHealth): HabitCost[] {
  const healthyWeight = 22.5 * (h.heightCm / 100) ** 2;
  const changes: [string, string, HeroHealth | null][] = [
    ["Smoking", "never having smoked", h.smoking !== "never" ? { ...h, smoking: "never" } : null],
    ["Weight", "a BMI of 22.5", Math.abs(h.weightKg - healthyWeight) > 2 ? { ...h, weightKg: healthyWeight } : null],
    ["Blood pressure", "115 mmHg", h.systolic > 120 ? { ...h, systolic: 115 } : null],
    ["Cholesterol", "170 mg/dL", h.cholesterol > 180 ? { ...h, cholesterol: 170 } : null],
    ["Exercise", "300 minutes a week", h.exercise < 300 ? { ...h, exercise: 300 } : null],
    ["Alcohol", "not drinking", h.drinks > 0 ? { ...h, drinks: 0 } : null],
    ["Diabetes", "no diabetes", h.diabetes ? { ...h, diabetes: false } : null],
    ["Fruit and vegetables", "10 servings a day", h.fruitVeg < 10 ? { ...h, fruitVeg: 10 } : null],
    ["Whole grains", "3 servings a day", h.wholeGrains < 3 ? { ...h, wholeGrains: 3 } : null],
    ["Processed meat", "none", h.processedMeat > 0 ? { ...h, processedMeat: 0 } : null],
    ["Red meat", "none", h.redMeat > 0 ? { ...h, redMeat: 0 } : null],
    ["Nuts", "5 handfuls a week", h.nuts < 5 ? { ...h, nuts: 5 } : null],
    ["Sugary drinks", "none", h.sugaryDrinks > 0 ? { ...h, sugaryDrinks: 0 } : null],
    ["Salt", `${SODIUM_GUIDELINE} g of sodium a day (and the blood pressure that goes with it)`, h.sodium > SODIUM_GUIDELINE ? withSodium(h, SODIUM_GUIDELINE) : null],
    ["Drugs", "not using them", h.drugs !== "none" ? { ...h, drugs: "none" } : null],
    ["Air pollution", `WHO's guideline, ${AIR_GUIDELINE} µg/m³`, h.pm25 > AIR_GUIDELINE ? { ...h, pm25: AIR_GUIDELINE } : null],
    ["Job", "an average-risk job", (JOBS.find((j) => j.id === h.job)?.rate ?? AVERAGE_WORKER) > AVERAGE_WORKER && h.age < 70 ? { ...h, job: "most" } : null],
  ];
  const now = healthyLife(base, b, h);
  return changes
    .filter((c): c is [string, string, HeroHealth] => c[2] !== null)
    .map(([factor, instead, other]) => {
      const then = healthyLife(base, b, other);
      return { factor, instead, healthy: then.healthy - now.healthy, years: then.life - now.life };
    })
    .filter((c) => c.healthy > 0.05)
    .sort((x, y) => y.healthy - x.healthy);
}

/** A healthy hero of the same age, sex, height and home (never smoked, BMI 22.5, 115 mmHg, 170 mg/dL, 300 minutes' exercise, no
 * alcohol, diabetes, processed or red meat, sugary drinks or drugs, at least 10 servings of fruit and vegetables and 3 of whole
 * grains a day and 5 handfuls of nuts a week, at most 2 g of sodium a day), for comparison. */
export function healthyTwin(h: HeroHealth): HeroHealth {
  return {
    ...h,
    smoking: "never",
    weightKg: 22.5 * (h.heightCm / 100) ** 2,
    systolic: 115,
    cholesterol: 170,
    exercise: 300,
    drinks: 0,
    diabetes: false,
    fruitVeg: Math.max(h.fruitVeg, 10),
    wholeGrains: Math.max(h.wholeGrains, 3),
    processedMeat: 0,
    redMeat: 0,
    nuts: Math.max(h.nuts, 5),
    sugaryDrinks: 0,
    sodium: Math.min(h.sodium, SODIUM_GUIDELINE),
    drugs: "none",
  };
}

/** Whether a cause sits under another on WHO's list (the codes run in order, a cause's parts following it at deeper levels). */
function isUnder(b: Burden, code: number, parent: number): boolean {
  const i = b.causes.findIndex((c) => c.code === parent);
  if (i < 0) return false;
  const level = b.causes[i].level;
  for (let j = i + 1; j < b.causes.length && b.causes[j].level > level; j++) if (b.causes[j].code === code) return true;
  return false;
}

// --- The burden of each risk factor -----------------------------------------------------------------------------------

/** The risk factors, each with its healthiest level (the "theoretical minimum risk exposure level") and a hero there; the
 * hero model's causes it leaves out, and WHO causes that are wholly its own (alcohol and drug use disorders, which on WHO's
 * list include deaths from drug overdoses). */
export const FACTORS: { factor: string; label: string; healthiest: string; at: (h: HeroHealth) => HeroHealth; leaveOut?: string[]; whole?: number[]; via?: string; onlyThroughDiabetes?: boolean }[] = [
  { factor: "Smoking", label: "🚬 Smoking", healthiest: "never having smoked", at: (h) => ({ ...h, smoking: "never" }) },
  { factor: "Weight", label: "⚖️ High body weight", healthiest: "a BMI of 22.5", at: (h) => ({ ...h, weightKg: 22.5 * (h.heightCm / 100) ** 2 }), leaveOut: ["accidents"] },
  { factor: "Blood pressure", label: "🩸 High blood pressure", healthiest: "115 mmHg", at: (h) => ({ ...h, systolic: 115 }) },
  { factor: "Diabetes", label: "🍬 Diabetes", healthiest: "no diabetes", at: (h) => ({ ...h, diabetes: false }), leaveOut: ["diabetes"] },
  { factor: "Cholesterol", label: "🧈 High cholesterol", healthiest: "170 mg/dL", at: (h) => ({ ...h, cholesterol: 170 }) },
  { factor: "Exercise", label: "🛋️ Too little exercise", healthiest: "300 minutes a week", at: (h) => ({ ...h, exercise: 300 }) },
  { factor: "Alcohol", label: "🍺 Alcohol", healthiest: "not drinking", at: (h) => ({ ...h, drinks: 0 }), whole: [860] },
  { factor: "Fruit and vegetables", label: "🥦 Too few fruit and vegetables", healthiest: "10 servings a day (800 g)", at: (h) => ({ ...h, fruitVeg: Math.max(h.fruitVeg, 10) }) },
  { factor: "Whole grains", label: "🌾 Too few whole grains", healthiest: "3 servings a day (90 g)", at: (h) => ({ ...h, wholeGrains: Math.max(h.wholeGrains, 3) }) },
  { factor: "Processed meat", label: "🥓 Processed meat", healthiest: "none", at: (h) => ({ ...h, processedMeat: 0 }) },
  { factor: "Red meat", label: "🥩 Red meat", healthiest: "none", at: (h) => ({ ...h, redMeat: 0 }) },
  { factor: "Nuts", label: "🥜 Too few nuts", healthiest: "5 handfuls a week (20 g a day)", at: (h) => ({ ...h, nuts: Math.max(h.nuts, 5) }) },
  // Sugary drinks act only through getting diabetes here: their share of it, and of the heart disease and stroke it brings.
  { factor: "Sugary drinks", label: "🥤 Sugary drinks", healthiest: "none", at: (h) => ({ ...h, sugaryDrinks: 0 }), onlyThroughDiabetes: true },
  // Salt acts through blood pressure: its share is what blood pressure would fall by, everyone at 2 g of sodium a day.
  { factor: "Salt", label: "🧂 Too much salt", healthiest: `${SODIUM_GUIDELINE} g of sodium a day (WHO's limit)`, at: (h) => withSodium(h, Math.min(h.sodium, SODIUM_GUIDELINE), saltSlope()), via: "Blood pressure" },
  // Overdoses are in WHO's drug use disorders (and in the hero model's accidents), so accidents are left out here.
  { factor: "Drugs", label: "💊 Drug use", healthiest: "not using drugs", at: (h) => ({ ...h, drugs: "none" }), leaveOut: ["accidents"], whole: [870] },
  { factor: "Air pollution", label: "🏭 Air pollution (PM2.5)", healthiest: `WHO's guideline, ${AIR_GUIDELINE} µg/m³`, at: (h) => ({ ...h, pm25: Math.min(h.pm25, AIR_GUIDELINE) }) },
];

/** Whether a hero has diabetes, against everyone of their age and sex (for the burden, which is everyone's). */
const population = (h: HeroHealth) => ({ hero: h.diabetes ? 1 : 0, like: diabetesShare(h.age + 0.5) });

/** Adults' age groups on WHO's list (its two children's groups have none of these exposures here) and an age in each. */
const ADULT_AGES: [number, number][] = [
  [2, 22],
  [3, 40],
  [4, 55],
  [5, 65],
  [6, 78],
];

export interface FactorBurden {
  factor: string;
  label: string;
  healthiest: string;
  /** DALYs a year per 100,000 people it causes, and their share of all DALYs. */
  daly: number;
  share: number;
  /** By cause, biggest first. */
  byCause: { id: string; name: string; daly: number }[];
}

/**
 * Each risk factor's burden in the United States: for each cause and each adult age group and sex, the share of its DALYs
 * that would go if everyone were at the factor's healthiest level (the population attributable fraction), times WHO's DALYs.
 * The fraction is 1 − E[RR at the healthiest level] / E[RR across people] = 1 minus the relative risk, against the average
 * person, of someone at the healthiest level: the hero model's own relative risks and spread of each factor across US adults
 * (risk.ts). Alcohol and drug use disorders (WHO's causes, drug overdoses among them) count wholly to alcohol and drugs, as
 * GBD counts them. Otherwise it covers only the causes the hero model has (GBD counts more: smoking's tuberculosis and
 * cataracts, weight's osteoarthritis and back pain, alcohol's injuries, air pollution's lung cancer and COPD), so it's a
 * floor. Family history and genes, which no one can change, are left out.
 */
export function burdenByFactor(b: Burden, who: Who = "all"): FactorBurden[] {
  const sexes: Sex[] = who === "all" ? ["F", "M"] : [who];
  const byCode = new Map(b.causes.map((c) => [c.code, c]));
  const allCauses = byCode.get(0)!;
  const people = sexes.reduce((s, x) => s + b.population[x].reduce((t, v) => t + v, 0), 0);
  const total = sexes.reduce((s, x) => s + allCauses.daly[x].reduce((t, v) => t + v, 0), 0);
  return FACTORS.map((f) => {
    const byCause = new Map<string, { id: string; name: string; daly: number }>();
    for (const sex of sexes) {
      for (const [band, age] of ADULT_AGES) {
        const typical = { ...typicalHero(sex, age), sodium: US_SODIUM[sex] };
        const healthiest = f.at(typical);
        // Getting diabetes: the share of new cases (so, in time, of people with it) that would go, times WHO's diabetes DALYs;
        // for sugary drinks, also of the heart disease and stroke diabetes brings.
        const onset = effects(ONSET_OUTCOME(), healthiest, age + 0.5).find((x) => x.factor === f.factor);
        if (onset && onset.rr < 1) {
          const paf = 1 - onset.rr;
          const credit = (id: string, name: string, daly: number) => {
            const row = byCause.get(id) ?? { id, name, daly: 0 };
            row.daly += daly;
            byCause.set(id, row);
          };
          credit("diabetes", "Diabetes", paf * (byCode.get(OUTCOME_CAUSE.diabetes)?.daly[sex][band] ?? 0));
          if (f.onlyThroughDiabetes)
            for (const id of ["ihd", "stroke"]) {
              const o = OUTCOMES.find((x) => x.id === id)!;
              const d = effects(o, { ...typical, diabetes: false }, age + 0.5, { hero: 0, like: diabetesShare(age + 0.5) }).find((x) => x.factor === "Diabetes")?.rr ?? 1;
              credit(id, o.name, paf * (1 - d) * (byCode.get(OUTCOME_CAUSE[id])?.daly[sex][band] ?? 0));
            }
        }
        for (const code of f.whole ?? []) {
          const cause = byCode.get(code);
          if (!cause) continue;
          const id = `who-${code}`;
          const row = byCause.get(id) ?? { id, name: causeName(cause), daly: 0 };
          row.daly += cause.daly[sex][band];
          byCause.set(id, row);
        }
        for (const o of OUTCOMES) {
          const code = OUTCOME_CAUSE[o.id];
          if (!code || (o.sex && o.sex !== sex) || f.leaveOut?.includes(o.id)) continue;
          const factor = f.via ?? f.factor;
          const e = effects(o, healthiest, age + 0.5, population(healthiest)).find((x) => x.factor === factor);
          if (!e) continue;
          // Against the average person (1), or, for a factor acting through another, against the typical hero's own.
          const now = f.via ? (effects(o, typical, age + 0.5, population(typical)).find((x) => x.factor === factor)?.rr ?? 1) : 1;
          if (e.rr >= now) continue;
          const paf = 1 - e.rr / now;
          const daly = paf * (byCode.get(code)?.daly[sex][band] ?? 0);
          const row = byCause.get(o.id) ?? { id: o.id, name: o.name, daly: 0 };
          row.daly += daly;
          byCause.set(o.id, row);
        }
      }
    }
    const rows = [...byCause.values()].map((r) => ({ ...r, daly: (1e5 * r.daly) / people })).sort((x, y) => y.daly - x.daly);
    const daly = rows.reduce((s, r) => s + r.daly, 0);
    return { factor: f.factor, label: f.label, healthiest: f.healthiest, daly, share: (daly * people) / 1e5 / total, byCause: rows };
  }).sort((x, y) => y.daly - x.daly);
}

export const GBD_US_2021 = {
  label: "GBD 2021 US Burden of Disease Collaborators, Lancet 2024 (88 risk factors, 155 outcomes, by state)",
  url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11120204/",
};

// --- The trials' conditions, ranked by burden -------------------------------------------------------------------------

/** The clinical trials' conditions (scripts/trials.py) as WHO's causes, where WHO has one (heart failure, for one, it counts under its causes). */
export const CONDITION_CAUSES: Record<string, number[]> = {
  heart: [1130],
  stroke: [1140],
  diabetes: [800],
  "lung-cancer": [680],
  copd: [1180],
  "breast-cancer": [700],
  depression: [830],
  dementia: [950],
  ckd: [1270],
  "back-pain": [1380],
  hypertension: [1120],
  cardiomyopathy: [1150],
  "colorectal-cancer": [650],
  "prostate-cancer": [740],
  "pancreatic-cancer": [670],
  "stomach-cancer": [640],
  "liver-cancer": [660],
  "esophageal-cancer": [630],
  leukemia: [770],
  lymphoma: [761, 762],
  myeloma: [763],
  "ovarian-cancer": [730],
  "cervical-cancer": [710],
  "uterine-cancer": [720],
  "bladder-cancer": [750],
  "kidney-cancer": [745],
  "brain-cancer": [751],
  melanoma: [691],
  "skin-cancer": [692],
  "thyroid-cancer": [754],
  "head-neck-cancer": [620, 753],
  asthma: [1190],
  gout: [1370],
  parkinsons: [960],
  epilepsy: [970],
  ms: [980],
  migraine: [990, 1000],
  anxiety: [880],
  bipolar: [840],
  schizophrenia: [850],
  eating: [890],
  autism: [900],
  adhd: [911],
  suicide: [1610],
  alcohol: [860],
  opioid: [871],
  "drug-use": [872, 873, 874, 875],
  osteoarthritis: [1360],
  rheumatoid: [1350],
  cirrhosis: [1230],
  ibd: [1244],
  "ulcer-reflux": [1220, 1241],
  pancreatitis: [1248],
  gallstones: [1246],
  hiv: [100],
  tb: [30],
  malaria: [220],
  pneumonia: [390],
  covid: [395],
  "hep-b": [190],
  "hep-c": [200],
  diarrhea: [110],
  sti: [40],
  meningitis: [170],
  tropical: [240, 250, 260, 300],
  preterm: [500],
  infertility: [1310],
  glaucoma: [1030],
  amd: [1060],
  cataract: [1040],
  "hearing-loss": [1080],
  "sickle-cell": [812],
  thalassemia: [811],
  "iron-anemia": [580],
  bph: [1280],
  "kidney-stones": [1290],
  dental: [1480, 1490],
  injuries: [1510],
};

/** A trial condition's US DALYs a year per 100,000 people (all ages, both sexes), or null if WHO has no cause for it. */
export function conditionBurden(b: Burden, condition: string): number | null {
  const codes = CONDITION_CAUSES[condition];
  if (!codes) return null;
  const people = [...b.population.F, ...b.population.M].reduce((s, x) => s + x, 0);
  let daly = 0;
  for (const code of codes) {
    const c = b.causes.find((x) => x.code === code);
    if (c) daly += [...c.daly.F, ...c.daly.M].reduce((s, x) => s + x, 0);
  }
  return (1e5 * daly) / people;
}

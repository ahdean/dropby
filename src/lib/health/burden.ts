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
import {
  AIR_GUIDELINE,
  AIR_US,
  AVERAGE_WORKER,
  JOBS,
  ONSET_OUTCOME,
  OUTCOMES,
  SODIUM_GUIDELINE,
  US_POPULATION,
  US_SODIUM,
  baseRate,
  diabetesShare,
  diabetesState,
  effects,
  heroRate,
  populationFrom,
  saltSlope,
  typicalHero,
  withSodium,
  type Baseline,
  type HeroHealth,
  type PlacePeople,
  type Population,
  type Sex,
} from "./risk";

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
  /** For a state: the country's DALYs a year per 100,000 for the cause, and where the state's deaths and illness came from (null: no state data, so the country's). */
  us?: number;
  usYll?: number;
  usYld?: number;
  deathsFrom?: string | null;
  illnessFrom?: string | null;
}

/** The United States' burden by cause (the most detailed causes), for everyone or one sex, all ages or one age group, per
 * 100,000 people, biggest first; or, with `place`, a state's (see stateRatios). */
export function usBurden(b: Burden, who: Who = "all", age: number | "all" = "all", place?: { data: StateData; state: string }): CauseBurden[] {
  const sexes: Sex[] = who === "all" ? ["F", "M"] : [who];
  const ages = age === "all" ? b.ages.map((_, i) => i) : [age];
  const sum = (by: Record<Sex, number[]>, k: (sex: Sex) => number = () => 1) => sexes.reduce((s, x) => s + k(x) * ages.reduce((t, i) => t + (by[x][i] ?? 0), 0), 0);
  const people = sum(b.population);
  return b.causes
    .filter((c) => c.leaf && c.code !== 0)
    .map((cause) => {
      const us = (1e5 * sum(cause.daly)) / people;
      const usYld = Math.min(us, (1e5 * sum(cause.yld)) / people);
      if (!place) return { cause, daly: us, yld: usYld, yll: us - usYld };
      const r = (sex: Sex) => stateRatios(place.data, place.state, cause.code, sex);
      const yll = Math.max(0, (1e5 * (sum(cause.daly, (x) => r(x).yll) - sum(cause.yld, (x) => r(x).yll))) / people);
      const yld = (1e5 * sum(cause.yld, (x) => r(x).yld)) / people;
      const one = r(sexes[0]);
      return { cause, daly: yll + yld, yll, yld, us, usYll: us - usYld, usYld, deathsFrom: one.deathsFrom, illnessFrom: one.illnessFrom };
    })
    .filter((c) => c.daly > 0)
    .sort((a, b2) => b2.daly - a.daly);
}

// --- States ----------------------------------------------------------------------------------------------------------

/** Whether the tab shows the state estimates built here with this tab's own methods (each state's burden of disease, its
 * burden by risk factor, and the hero's "where they live" adjustment). Off for now: the code and data stay, and tests
 * still cover them, so they can come back once the methods are understood and checked. */
export const SHOW_STATE_ESTIMATES = false;

/** Each state against the country (public/health/states.json, made by scripts/health-baselines.py): deaths by cause
 * (age-adjusted, 2019), cancer deaths by site and sex, and how many adults have eight long-term conditions (age-standardised). */
export interface StateData {
  source: string;
  year: number;
  states: string[];
  /** The country's rates (deaths per 100,000, age-adjusted; infant deaths per 1,000 births; "illness:" keys, the % of adults with it). */
  us: Record<string, number>;
  deaths: Record<string, Record<string, number>>;
  cancers: { span: string; ratios: Record<string, Record<string, Partial<Record<Sex, number>>>> };
  illness: Record<string, Record<string, number>>;
  /** Risk factors: each state's age-standardised share against the country's (BRFSS 2019), and PM2.5 (µg/m³). */
  exposures?: Record<string, Record<string, number>>;
}

let statesPromise: Promise<StateData | null> | null = null;
export function loadStates(): Promise<StateData | null> {
  statesPromise ??= fetch("/health/states.json")
    .then((r) => (r.ok ? (r.json() as Promise<StateData>) : null))
    .catch(() => {
      statesPromise = null;
      return null;
    });
  return statesPromise;
}

/** What stands in for each of WHO's causes' deaths in a state: a cause on NCHS's Stats of the States (by its page name). */
const STATE_DEATHS: [number[], string][] = [
  [[1110, 1130, 1150, 1160], "heart-disease"],
  [[1120], "hypertension"],
  [[1140, 1141, 1142], "stroke"],
  [[1180, 1190, 1200], "respiratory-disease"],
  [[950], "alzheimers"],
  [[960], "parkinsons-disease"],
  [[800], "diabetes"],
  [[1270, 1271, 1272, 1273], "kidney-disease"],
  [[860, 1230, 1231, 1232, 1233, 1234], "liver-disease"],
  [[870, 871, 872, 873, 874, 875], "drug-overdose"],
  [[390], "flu-pneumonia"],
  [[1530, 1540, 1550, 1560, 1570, 1575, 1580, 1590], "accidents"],
  [[1610], "suicide"],
  [[1620, 1630], "homicide"],
  // Newborns' conditions, cot deaths and birth defects (most of whose deaths are of babies): infant deaths.
  [[500, 510, 520, 530, 1505, 1410, 1420, 1430, 1440, 1450, 1460], "infant-mortality"],
];
/** WHO's cancers, as U.S. Cancer Statistics' sites (cancer deaths by state and sex); other cancers take all cancers'. */
const STATE_CANCERS: Record<number, string> = {
  621: "Oral Cavity and Pharynx",
  622: "Oral Cavity and Pharynx",
  623: "Oral Cavity and Pharynx",
  630: "Esophagus",
  640: "Stomach",
  650: "Colon and Rectum",
  661: "Liver and Intrahepatic Bile Duct",
  662: "Liver and Intrahepatic Bile Duct",
  663: "Liver and Intrahepatic Bile Duct",
  664: "Liver and Intrahepatic Bile Duct",
  670: "Pancreas",
  680: "Lung and Bronchus",
  691: "Melanomas of the Skin",
  700: "Female Breast",
  710: "Cervix",
  720: "Corpus and Uterus, NOS",
  730: "Ovary",
  740: "Prostate",
  742: "Testis",
  745: "Kidney and Renal Pelvis",
  750: "Urinary Bladder",
  751: "Brain and Other Nervous System",
  753: "Larynx",
  754: "Thyroid",
  755: "Mesothelioma",
  761: "Hodgkin Lymphoma",
  762: "Non-Hodgkin Lymphoma",
  763: "Myeloma",
  770: "Leukemias",
};
/** WHO's causes whose years lived with illness follow how many adults in the state have the condition (BRFSS); drug and
 * alcohol use disorders follow the state's overdose and liver deaths, as a stand-in (BRFSS doesn't ask). */
const STATE_ILLNESS: Record<number, string> = {
  800: "diabetes",
  831: "depression",
  832: "depression",
  1180: "copd",
  1190: "asthma",
  1350: "arthritis",
  1360: "arthritis",
  1270: "kidney",
  1271: "kidney",
  1272: "kidney",
  1273: "kidney",
  1130: "chd",
  1140: "stroke",
  1141: "stroke",
  1142: "stroke",
};
/** Plain names for what a state's numbers come from. */
const DEATHS_FROM: Record<string, string> = {
  "heart-disease": "heart disease deaths",
  hypertension: "high blood pressure deaths",
  stroke: "stroke deaths",
  "respiratory-disease": "chronic lung disease deaths",
  alzheimers: "Alzheimer's deaths",
  "parkinsons-disease": "Parkinson's deaths",
  diabetes: "diabetes deaths",
  "kidney-disease": "kidney disease deaths",
  "liver-disease": "liver disease deaths",
  "drug-overdose": "drug overdose deaths",
  "flu-pneumonia": "flu and pneumonia deaths",
  accidents: "accidental deaths",
  suicide: "suicides",
  homicide: "homicides",
  "infant-mortality": "infant deaths",
  cancer: "cancer deaths",
};
const ILLNESS_FROM: Record<string, string> = {
  diabetes: "adults with diabetes",
  depression: "adults ever told they have depression",
  copd: "adults with COPD",
  asthma: "adults with asthma",
  arthritis: "adults with arthritis",
  kidney: "adults with kidney disease",
  chd: "adults who've had heart disease or a heart attack",
  stroke: "adults who've had a stroke",
};
const ILLNESS_STAND_IN: Record<number, string> = { 860: "liver-disease", 871: "drug-overdose", 872: "drug-overdose", 873: "drug-overdose", 874: "drug-overdose", 875: "drug-overdose" };

/** How many times the country's a state's deaths (so years of life lost) and years lived with illness are for one of WHO's
 * causes and a sex, and what they're from (null: no state data, so the country's: ×1). */
export function stateRatios(d: StateData, state: string, code: number, sex: Sex): { yll: number; yld: number; deathsFrom: string | null; illnessFrom: string | null } {
  let yll = 1;
  let deathsFrom: string | null = null;
  const site = STATE_CANCERS[code];
  const siteRatio = site ? d.cancers.ratios[site]?.[state]?.[sex] : undefined;
  if (siteRatio !== undefined) {
    yll = siteRatio;
    deathsFrom = `${site.replace(", NOS", "").toLowerCase()} cancer deaths`;
  } else if (code >= 610 && code <= 790 && d.deaths.cancer?.[state] !== undefined) {
    yll = d.deaths.cancer[state];
    deathsFrom = DEATHS_FROM.cancer;
  } else {
    const key = STATE_DEATHS.find(([codes]) => codes.includes(code))?.[1];
    if (key && d.deaths[key]?.[state] !== undefined) {
      yll = d.deaths[key][state];
      deathsFrom = DEATHS_FROM[key];
    }
  }
  let yld = 1;
  let illnessFrom: string | null = null;
  const ill = STATE_ILLNESS[code];
  const stand = ILLNESS_STAND_IN[code];
  if (ill && d.illness[ill]?.[state] !== undefined) {
    yld = d.illness[ill][state];
    illnessFrom = ILLNESS_FROM[ill];
  } else if (stand && d.deaths[stand]?.[state] !== undefined) {
    yld = d.deaths[stand][state];
    illnessFrom = `${DEATHS_FROM[stand]}, as a stand-in`;
  }
  return { yll, yld, deathsFrom, illnessFrom };
}

/** A state's risk factors as a Population (lib/health/risk.ts's populationFrom), so the risk model centres on its people. */
export function populationOf(d: StateData, state: string): Population {
  return populationFrom(placePeople(d), state);
}

/** What populationFrom needs from the state data (scripts/health-baselines.py also puts it in baseline.json for the hero). */
export const placePeople = (d: StateData): PlacePeople => ({ us: d.us, exposures: d.exposures, diabetes: d.illness.diabetes, overdose: d.deaths["drug-overdose"] });

/** What a state's own figure for a risk factor is, against the country's (null: none, so the country's is used). */
export function stateExposure(d: StateData, state: string, factor: string): string | null {
  const pct = (key: string) => {
    const us = d.us[`exposure:${key}`];
    const r = d.exposures?.[key]?.[state];
    return us && r !== undefined ? `${(us * r).toFixed(1)}% here against ${us.toFixed(1)}% in the country` : null;
  };
  const items: [string, string][] = {
    Smoking: [["smoke", "smoking"], ["used to smoke", "former"]],
    Weight: [["have obesity", "obese"], ["are overweight", "overweight"]],
    Exercise: [["get no exercise outside work", "inactive"], ["get 150 minutes a week or more", "active"]],
    "Blood pressure": [["have been told they have high blood pressure", "highbp"]],
    Cholesterol: [["have been told their cholesterol is high", "highchol"]],
    Alcohol: [["drink heavily", "heavydrink"]],
    "Fruit and vegetables": [["eat fruit less than once a day", "lowfruit"], ["eat vegetables less than once a day", "lowveg"]],
  }[factor] as [string, string][] ?? [];
  const parts = items.map(([what, key]) => {
    const t = pct(key);
    return t ? `adults who ${what}: ${t}` : null;
  });
  if (factor === "Diabetes" && d.illness.diabetes?.[state] !== undefined) {
    const us = d.us["illness:diabetes"];
    parts.push(`adults told they have diabetes: ${(us * d.illness.diabetes[state]).toFixed(1)}% here against ${us.toFixed(1)}%`);
  }
  if (factor === "Air pollution") {
    const here = d.exposures?.pm25?.[state];
    parts.push(here !== undefined ? `fine particles (PM2.5): ${here.toFixed(1)} µg/m³ here against ${(d.us["exposure:pm25"] ?? AIR_US).toFixed(1)}` : "no state air figures (the country's used)");
  }
  if (factor === "Drugs" && d.deaths["drug-overdose"]?.[state] !== undefined) parts.push(`overdose deaths ×${d.deaths["drug-overdose"][state].toFixed(2)} the country's, standing in for how many use drugs`);
  const known = parts.filter((p): p is string => p !== null);
  if (!known.length) return null;
  const from = factor === "Air pollution" ? "EPA, 2019" : factor === "Drugs" ? "NCHS, 2019" : "BRFSS 2019, age-standardised";
  const text = `${known.join("; ")} (${from})`;
  return text[0].toUpperCase() + text.slice(1);
}

export interface StateTotal {
  state: string;
  /** DALYs, YLLs and YLDs a year per 100,000 people, age-standardised to the country (as if it had the country's ages). */
  daly: number;
  yll: number;
  yld: number;
}

/** Every state's burden, all causes, biggest first (for everyone or one sex, all ages or one age group). */
export function stateTotals(b: Burden, d: StateData, who: Who = "all", age: number | "all" = "all"): StateTotal[] {
  return d.states
    .map((state) => {
      const rows = usBurden(b, who, age, { data: d, state });
      const yll = rows.reduce((s, r) => s + r.yll, 0);
      const yld = rows.reduce((s, r) => s + r.yld, 0);
      return { state, daly: yll + yld, yll, yld };
    })
    .sort((x, y) => y.daly - x.daly);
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

/** The hero's relative risk for a cause's years lived with illness. Only relative risks for getting a disease (new cancers)
 * or having it (diabetes) say anything about living with it; those for dying of one don't, so for heart disease, stroke,
 * COPD and the rest those years stay at the average person's. Drugs' figures are left out: their studies counted deaths. */
function yldRR(base: Baseline, o: (typeof OUTCOMES)[number], h: HeroHealth, age: number, rr = heroRate(base, o, h, age).rr): number {
  // Diabetes: years lived with it go with the chance of having it (the hero's against everyone's).
  if (o.id === "diabetes") return effects(o, h, age, diabetesState(base, h, age)).find((e) => e.factor === "Diabetes")?.rr ?? 1;
  if (o.kind !== "cancer") return 1;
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

/** What each of the hero's habits and conditions costs them: the healthy years (and years of life) they'd gain with it changed to a
 * healthy one, everything else the same (smoking: quitting now, to a former smoker's risks). The relative risks are from
 * observational studies, so these are what the studies' associations imply, not proven gains. */
export function habitCosts(base: Baseline, b: Burden, h: HeroHealth): HabitCost[] {
  const healthyWeight = 22.5 * (h.heightCm / 100) ** 2;
  const changes: [string, string, HeroHealth | null][] = [
    // Quitting makes a smoker a former smoker, not a never smoker: their risks fall, but not all the way (Thun 2013).
    ["Smoking", "quitting now (a former smoker's risks)", h.smoking === "current" ? { ...h, smoking: "former" } : null],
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
const population = (h: HeroHealth, pop: Population = US_POPULATION) => ({ hero: h.diabetes ? 1 : 0, like: Math.min(0.9, diabetesShare(h.age + 0.5) * pop.diabetes) });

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
export function burdenByFactor(b: Burden, who: Who = "all", place?: { data: StateData; state: string }, only?: string): FactorBurden[] {
  const sexes: Sex[] = who === "all" ? ["F", "M"] : [who];
  const byCode = new Map(b.causes.map((c) => [c.code, c]));
  const allCauses = byCode.get(0)!;
  const people = sexes.reduce((s, x) => s + b.population[x].reduce((t, v) => t + v, 0), 0);
  // In a state: its own exposures to centre on, and its own DALYs for each cause (as usBurden makes them).
  const pop = place ? populationOf(place.data, place.state) : US_POPULATION;
  const dalyOf = (cause: BurdenCause | undefined, sex: Sex, band: number) => {
    if (!cause) return 0;
    if (!place) return cause.daly[sex][band];
    const r = stateRatios(place.data, place.state, cause.code, sex);
    const yld = Math.min(cause.daly[sex][band], cause.yld[sex][band]);
    return (cause.daly[sex][band] - yld) * r.yll + yld * r.yld;
  };
  const total = place
    ? b.causes.filter((c) => c.leaf && c.code !== 0).reduce((s, c) => s + sexes.reduce((t, x) => t + c.daly[x].reduce((u, _, band) => u + dalyOf(c, x, band), 0), 0), 0)
    : sexes.reduce((s, x) => s + allCauses.daly[x].reduce((t, v) => t + v, 0), 0);
  return FACTORS.filter((f) => !only || f.factor === only).map((f) => {
    const byCause = new Map<string, { id: string; name: string; daly: number }>();
    for (const sex of sexes) {
      for (const [band, age] of ADULT_AGES) {
        const typical = { ...typicalHero(sex, age), sodium: US_SODIUM[sex] };
        const healthiest = f.at(typical);
        // Getting diabetes: the share of new cases (so, in time, of people with it) that would go, times WHO's diabetes DALYs;
        // for sugary drinks, also of the heart disease and stroke diabetes brings.
        const onset = effects(ONSET_OUTCOME(), healthiest, age + 0.5, undefined, pop).find((x) => x.factor === f.factor);
        if (onset && onset.rr < 1) {
          const paf = 1 - onset.rr;
          const credit = (id: string, name: string, daly: number) => {
            const row = byCause.get(id) ?? { id, name, daly: 0 };
            row.daly += daly;
            byCause.set(id, row);
          };
          credit("diabetes", "Diabetes", paf * dalyOf(byCode.get(OUTCOME_CAUSE.diabetes), sex, band));
          if (f.onlyThroughDiabetes)
            for (const id of ["ihd", "stroke"]) {
              const o = OUTCOMES.find((x) => x.id === id)!;
              const d = effects(o, { ...typical, diabetes: false }, age + 0.5, population({ ...typical, diabetes: false }, pop), pop).find((x) => x.factor === "Diabetes")?.rr ?? 1;
              credit(id, o.name, paf * (1 - d) * dalyOf(byCode.get(OUTCOME_CAUSE[id]), sex, band));
            }
        }
        for (const code of f.whole ?? []) {
          const cause = byCode.get(code);
          if (!cause) continue;
          const id = `who-${code}`;
          const row = byCause.get(id) ?? { id, name: causeName(cause), daly: 0 };
          row.daly += dalyOf(cause, sex, band);
          byCause.set(id, row);
        }
        for (const o of OUTCOMES) {
          const code = OUTCOME_CAUSE[o.id];
          if (!code || (o.sex && o.sex !== sex) || f.leaveOut?.includes(o.id)) continue;
          const factor = f.via ?? f.factor;
          // Weight's burden counts all it does, through blood pressure too (Lu 2014's total hazard ratio), as GBD counts each
          // factor's; a hero's own risks count its part through blood pressure with blood pressure instead.
          const mode = f.factor === "Weight" ? "total" : "bp";
          const e = effects(o, healthiest, age + 0.5, population(healthiest, pop), pop, mode).find((x) => x.factor === factor);
          if (!e) continue;
          // Against the average person (1), or, for a factor acting through another, against the typical hero's own.
          const now = f.via ? (effects(o, typical, age + 0.5, population(typical, pop), pop, mode).find((x) => x.factor === factor)?.rr ?? 1) : 1;
          if (e.rr >= now) continue;
          const paf = 1 - e.rr / now;
          const daly = paf * dalyOf(byCode.get(code), sex, band);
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

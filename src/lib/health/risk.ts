import { loadPacked } from "@/lib/packed";
import { normalQuantile } from "./trials";
import { BMI_BANDS_US, CHOLESTEROL_US, DIET_US, DRINKS_US, EXERCISE_US, SMOKING as SMOKING_US, SYSTOLIC_US } from "./survey-data";

/**
 * The hero's risks: a made-up health profile (age, sex, weight, smoking, drink, exercise, blood pressure, cholesterol,
 * diabetes, family history, genes, food and salt, drugs, the air where they live) turned into the chance of each leading cause of death and each common cancer, this
 * year, over ten years and over a lifetime, and how many times an average person's of the same age and sex that is.
 *
 * All of it is observational evidence (🔭): nobody can be randomly assigned a gene, an age or a smoking habit. The method
 * is the usual one for risk prediction:
 *   - the average person's yearly rate, by age and sex, from United States records (public/health/baseline.json, made by
 *     scripts/health-baselines.py: deaths by cause from CDC WONDER, 2019; new cancers from U.S. Cancer Statistics);
 *   - each risk factor's relative risk, from the largest pooled studies (cited by each factor below);
 *   - each relative risk divided by its average across people of that age and sex (so an average person comes out at
 *     exactly ×1), and the factors multiplied together (assuming each acts on its own, as the risk models do);
 *   - risks over time from the yearly rates year by year, allowing for the chance of dying of something else first.
 * For BRCA1 and BRCA2 carriers the breast and ovarian cancer rates are the carriers' own (a penetrance curve).
 * A hero without diabetes can get it: each year, the US rate of new cases at their age raised or lowered by their weight,
 * exercise, smoking and food; their later years carry the chance they have it by then (diabetesState).
 */

export type Sex = "F" | "M";
export type Smoking = "never" | "former" | "current";

/** The hero's health: made up by the player (it isn't anyone's real health, and isn't sent anywhere). */
export interface HeroHealth {
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  smoking: Smoking;
  /** Standard drinks a week (14 g of alcohol each). */
  drinks: number;
  /** Minutes of moderate exercise a week (brisk walking; a minute of vigorous exercise counts double). */
  exercise: number;
  /** Systolic blood pressure, mmHg. */
  systolic: number;
  /** Total cholesterol, mg/dL. */
  cholesterol: number;
  diabetes: boolean;
  family: {
    /** A parent with heart disease or a stroke young (a father before 55, a mother before 65). */
    heart: boolean;
    /** Mother, sisters or daughters with breast cancer (0 to 3). */
    breast: number;
    /** A parent, brother or sister with bowel cancer. */
    colorectal: boolean;
    /** Father or brothers with prostate cancer (0 to 2). */
    prostate: number;
  };
  genes: { brca1: boolean; brca2: boolean };
  /** The US state they live in ("" for the country as a whole), and what they do (an id from JOBS). */
  place: string;
  job: string;
  /** Fruit and vegetables: servings a day (a piece of fruit, or half a cup: about 80 g). */
  fruitVeg: number;
  /** Whole grains: servings a day (a slice of wholemeal bread, or half a cup of oats or brown rice: about 30 g). */
  wholeGrains: number;
  /** Processed meat: servings a week (bacon, ham, hot dogs, sausages, deli meat: about 50 g). */
  processedMeat: number;
  /** Red meat (beef, pork, lamb, not processed): servings a week (a burger, a pork chop or a small steak: about 100 g). */
  redMeat: number;
  /** Nuts and peanuts: handfuls a week (about 28 g, an ounce). */
  nuts: number;
  /** Sugary drinks (soda, sweetened juice drinks, sweet tea, energy drinks): a day (a glass or small can, about 250 mL). */
  sugaryDrinks: number;
  /** Sodium: grams a day (a teaspoon of salt has 2.3 g). Its effect is through blood pressure: changing it moves `systolic`. */
  sodium: number;
  /** A drug they use regularly (an id from DRUGS), or "none". */
  drugs: string;
  /** Fine particles in the air where they live (PM2.5): the yearly average, µg/m³. */
  pm25: number;
}

export const AVERAGE_HERO: HeroHealth = {
  age: 40,
  sex: "F",
  heightCm: 163,
  weightKg: 77,
  smoking: "never",
  drinks: 3,
  exercise: 150,
  systolic: 121,
  cholesterol: 195,
  diabetes: false,
  family: { heart: false, breast: 0, colorectal: false, prostate: 0 },
  genes: { brca1: false, brca2: false },
  place: "",
  job: "most",
  fruitVeg: 5,
  wholeGrains: 1,
  processedMeat: 3,
  redMeat: 3,
  nuts: 2,
  sugaryDrinks: 0.5,
  sodium: 2.9,
  drugs: "none",
  pm25: 8.1,
};

/** A hero of this sex and age who lives and eats like most Americans (US averages, rounded). */
export function typicalHero(sex: Sex, age: number): HeroHealth {
  return sex === "F"
    ? { ...AVERAGE_HERO, sex, age }
    : { ...AVERAGE_HERO, sex, age, heightCm: 176, weightKg: 90, processedMeat: 5, redMeat: 5, nuts: 3, sugaryDrinks: 1, sodium: 4 };
}

export const bmiOf = (h: Pick<HeroHealth, "heightCm" | "weightKg">) => h.weightKg / (h.heightCm / 100) ** 2;

// --- The average person's rates ------------------------------------------------------------------------------

export interface Baseline {
  deaths: { source: string; ages: [number, number][]; rates: Record<string, Partial<Record<Sex, number[]>>> };
  cancers: { source: string; ages: [number, number][]; rates: Record<string, Partial<Record<Sex, number[]>>> };
  per: number;
  /** Each state's rates against the whole country's: deaths by cause (age-adjusted), and new cancers by site and sex. */
  places?: { source: string; deaths: Record<string, Record<string, number>>; cancers: Record<string, Record<string, Partial<Record<Sex, number>>>>; people?: PlacePeople };
  /** Fine particles (PM2.5, µg/m³) where people live: the country's average and spread, and each state's. */
  air?: { source: string; us: number; sd: number; states: Record<string, number> };
}

let baselinePromise: Promise<Baseline | null> | null = null;
export function loadBaseline(): Promise<Baseline | null> {
  baselinePromise ??= loadPacked<Baseline>("/health/baseline.json").catch(() => {
    baselinePromise = null;
    return null;
  });
  return baselinePromise;
}

/** A yearly rate (per person) at an exact age: log-linear between the age groups' middles; past the last group's middle
 * rising 8.5% a year (deaths in old age roughly double every eight years). */
export function rateAt(ages: readonly [number, number][], rates: readonly number[], per: number, age: number, growOld = true): number {
  const mids = ages.map(([lo, hi]) => (lo + hi) / 2);
  const last = mids.length - 1;
  const r = (i: number) => Math.max(rates[i], 1e-4) / per;
  if (age <= mids[0]) return rates[0] / per;
  if (age >= mids[last]) return r(last) * (growOld ? Math.exp(0.085 * (age - mids[last])) : 1);
  let i = 0;
  while (mids[i + 1] < age) i++;
  const t = (age - mids[i]) / (mids[i + 1] - mids[i]);
  if (rates[i] <= 0 && rates[i + 1] <= 0) return 0;
  return Math.exp(Math.log(r(i)) * (1 - t) + Math.log(r(i + 1)) * t);
}

// --- The outcomes ----------------------------------------------------------------------------------------------

export type Organ = "body" | "brain" | "lungs" | "heart" | "breast" | "liver" | "pancreas" | "kidneys" | "bowel" | "prostate" | "ovaries" | "skin";

export interface Outcome {
  id: string;
  name: string;
  /** Dying of it, getting it (a cancer found), or getting a condition that lasts (type 2 diabetes). */
  kind: "death" | "cancer" | "onset";
  organ: Organ;
  sex?: Sex;
  /** Its key in the baseline (a cause of death, or a cancer site). */
  base: string;
  about: string;
}

export const OUTCOMES: Outcome[] = [
  { id: "all", name: "Dying of any cause", kind: "death", organ: "body", base: "all", about: "Every cause of death together: the risk a life insurer would want." },
  { id: "ihd", name: "Heart disease", kind: "death", organ: "heart", base: "ihd", about: "Dying of coronary heart disease: heart attacks and the narrowed arteries behind them. The leading cause of death in the United States." },
  { id: "stroke", name: "Stroke", kind: "death", organ: "brain", base: "stroke", about: "Dying of a stroke: a blocked or burst blood vessel in the brain." },
  { id: "lung", name: "Lung cancer", kind: "cancer", organ: "lungs", base: "lung", about: "Being found to have lung cancer. Most lung cancers are caused by smoking." },
  { id: "copd", name: "COPD", kind: "death", organ: "lungs", base: "copd", about: "Dying of chronic obstructive lung disease (emphysema and chronic bronchitis), mostly caused by smoking." },
  { id: "breast", name: "Breast cancer", kind: "cancer", organ: "breast", sex: "F", base: "breast", about: "Being found to have breast cancer: about one woman in eight in the United States is in her lifetime." },
  { id: "colorectal", name: "Bowel cancer", kind: "cancer", organ: "bowel", base: "colorectal", about: "Being found to have colorectal (bowel) cancer." },
  { id: "prostate", name: "Prostate cancer", kind: "cancer", organ: "prostate", sex: "M", base: "prostate", about: "Being found to have prostate cancer: common, and often slow-growing." },
  { id: "pancreas", name: "Pancreatic cancer", kind: "cancer", organ: "pancreas", base: "pancreas", about: "Being found to have cancer of the pancreas: uncommon, but one of the deadliest." },
  { id: "ovary", name: "Ovarian cancer", kind: "cancer", organ: "ovaries", sex: "F", base: "ovary", about: "Being found to have ovarian cancer." },
  { id: "melanoma", name: "Melanoma", kind: "cancer", organ: "skin", base: "melanoma", about: "Being found to have melanoma, the most serious skin cancer (sunburn and fair skin raise it; not modelled yet)." },
  { id: "diabetes", name: "Diabetes", kind: "death", organ: "pancreas", base: "diabetes", about: "Dying of diabetes and its complications." },
  {
    id: "getdiabetes",
    name: "Getting diabetes",
    kind: "onset",
    organ: "pancreas",
    base: "diabetes",
    about: "Being found to have diabetes (nearly all type 2 in adults): about one adult in a hundred a year in late middle age. Weight is by far its biggest risk factor; exercise and some foods lower it. Once they have it, it raises heart disease, stroke and dying of any cause, and it's counted in your hero's later years.",
  },
  { id: "alzheimer", name: "Alzheimer's", kind: "death", organ: "brain", base: "alzheimer", about: "Dying of Alzheimer's disease (age is by far its biggest risk factor)." },
  { id: "kidney", name: "Kidney disease", kind: "death", organ: "kidneys", base: "kidney", about: "Dying of kidney failure and other kidney disease." },
  { id: "liver", name: "Liver disease", kind: "death", organ: "liver", base: "liver", about: "Dying of chronic liver disease and cirrhosis: alcohol and fatty liver are its main causes." },
  { id: "accidents", name: "Accidents", kind: "death", organ: "body", base: "accidents", about: "Dying in an accident: falls, road crashes, poisonings (including drug overdoses), drowning and the rest." },
  { id: "suicide", name: "Suicide", kind: "death", organ: "brain", base: "suicide", about: "Dying by suicide. If this is on your mind, the 988 Suicide and Crisis Lifeline is there (call or text 988 in the US)." },
];

// --- The risk factors ---------------------------------------------------------------------------------------------

export interface Source {
  label: string;
  url: string;
}

/** A risk factor's effect on one outcome for this hero: the relative risk against someone without it (or at the reference
 * level), and against the average person of the same age and sex. */
export interface Effect {
  factor: string;
  /** What the hero has ("Current smoker", "BMI 31"). */
  value: string;
  /** Against the average person of the same age and sex. */
  rr: number;
  source: Source;
}

const S = {
  thun: { label: "Thun et al., N Engl J Med 2013 (US cohorts 2000–2010)", url: "https://pubmed.ncbi.nlm.nih.gov/23343064/" },
  gbmc: { label: "Global BMI Mortality Collaboration, Lancet 2016 (239 studies)", url: "https://pubmed.ncbi.nlm.nih.gov/27423262/" },
  psc09: { label: "Prospective Studies Collaboration, Lancet 2009 (BMI and cause of death, 900,000 adults)", url: "https://pubmed.ncbi.nlm.nih.gov/19299006/" },
  lewington: { label: "Lewington et al., Lancet 2002 (blood pressure, one million adults)", url: "https://pubmed.ncbi.nlm.nih.gov/12493255/" },
  psc07: { label: "Prospective Studies Collaboration, Lancet 2007 (cholesterol, 900,000 adults)", url: "https://pubmed.ncbi.nlm.nih.gov/18061058/" },
  erfc10: { label: "Emerging Risk Factors Collaboration, Lancet 2010 (diabetes, 102 studies)", url: "https://pubmed.ncbi.nlm.nih.gov/20609967/" },
  erfc11: { label: "Emerging Risk Factors Collaboration, N Engl J Med 2011 (diabetes and cause of death)", url: "https://pubmed.ncbi.nlm.nih.gov/21366474/" },
  ndsr: { label: "CDC National Diabetes Statistics Report (how many have diabetes, by age)", url: "https://www.cdc.gov/diabetes/php/data-research/index.html" },
  arem: { label: "Arem et al., JAMA Intern Med 2015 (exercise, 661,000 adults)", url: "https://pubmed.ncbi.nlm.nih.gov/25844730/" },
  wood: { label: "Wood et al., Lancet 2018 (alcohol, 599,912 drinkers)", url: "https://pubmed.ncbi.nlm.nih.gov/29676281/" },
  zhao23: { label: "Zhao et al., JAMA Network Open 2023 (alcohol and dying of any cause, against lifetime non-drinkers)", url: "https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2802963" },
  lu14: { label: "Lu et al., Lancet 2014 (BMI, its mediators and heart disease and stroke, 97 cohorts)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3959199/" },
  hamajima: { label: "Hamajima et al., Br J Cancer 2002 (alcohol and breast cancer, 53 studies)", url: "https://pubmed.ncbi.nlm.nih.gov/12439712/" },
  llamosas: { label: "Llamosas-Falcón et al., Hepatol Int 2023 (alcohol and cirrhosis deaths)", url: "https://link.springer.com/article/10.1007/s12072-023-10584-z" },
  lloydjones: { label: "Lloyd-Jones et al., JAMA 2004 (parents' early heart disease, Framingham)", url: "https://pubmed.ncbi.nlm.nih.gov/15138242/" },
  cghfbc: { label: "Collaborative Group on Hormonal Factors in Breast Cancer, Lancet 2001 (family history, 52 studies)", url: "https://pubmed.ncbi.nlm.nih.gov/11705483/" },
  butterworth: { label: "Butterworth et al., Eur J Cancer 2006 (family history and bowel cancer)", url: "https://pubmed.ncbi.nlm.nih.gov/16338133/" },
  kicinski: { label: "Kiciński et al., PLoS One 2011 (family history and prostate cancer)", url: "https://pubmed.ncbi.nlm.nih.gov/22073129/" },
  kuchenbaecker: { label: "Kuchenbaecker et al., JAMA 2017 (BRCA1 and BRCA2 carriers, 9,856 women)", url: "https://pubmed.ncbi.nlm.nih.gov/28632866/" },
  nhis: { label: "CDC National Health Interview Survey 2019 (how many smoke, by age)", url: "https://www.cdc.gov/mmwr/volumes/69/wr/mm6946a4.htm" },
  nhanes: { label: "CDC NHANES 2017–2020 (weight, blood pressure and cholesterol across US adults)", url: "https://www.cdc.gov/nchs/nhanes/" },
  aune17: { label: "Aune et al., Int J Epidemiol 2017 (fruit and vegetables, 95 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5837313/" },
  aune16: { label: "Aune et al., BMJ 2016 (whole grains, 45 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4908315/" },
  micha: { label: "Micha et al., Circulation 2010 (processed meat and heart disease, 20 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2885952/" },
  chan: { label: "Chan et al., PLoS One 2011 (processed meat and bowel cancer, 21 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3108955/" },
  nci: { label: "National Cancer Institute, usual dietary intakes of US adults (NHANES 2007–2010)", url: "https://epi.grants.cancer.gov/diet/usualintakes/national-data-usual-dietary-intakes-2007-to-2010.pdf" },
  aune16nuts: { label: "Aune et al., BMC Med 2016 (nuts, 20 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5137221/" },
  imamura: { label: "Imamura et al., BMJ 2015 (sugary drinks and type 2 diabetes, 17 cohorts; allowing for weight)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4510779/" },
  ndsr2020: { label: "CDC National Diabetes Statistics Report 2020 (new cases of diabetes by age, 2017–2018)", url: "https://stacks.cdc.gov/view/cdc/85309" },
  guh: { label: "Guh et al., BMC Public Health 2009 (weight and type 2 diabetes, 89 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC2667420/" },
  smith16: { label: "Smith et al., Diabetologia 2016 (exercise and type 2 diabetes, 28 cohorts)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6207340/" },
  willi: { label: "Willi et al., JAMA 2007 (smoking and type 2 diabetes, 25 cohorts, 1.2 million people)", url: "https://pubmed.ncbi.nlm.nih.gov/18073361/" },
  schwingshackl: { label: "Schwingshackl et al., Eur J Epidemiol 2017 (whole grains, fruit, vegetables and type 2 diabetes)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5506108/" },
  li24: { label: "Li et al., Lancet Diabetes Endocrinol 2024 (meat and type 2 diabetes, 31 cohorts, 1.97 million adults)", url: "https://pubmed.ncbi.nlm.nih.gov/39174161/" },
  he13: { label: "He, Li and MacGregor, BMJ 2013 (Cochrane review of 34 randomised trials of less salt)", url: "https://pubmed.ncbi.nlm.nih.gov/23558162/" },
  nchsSsb: { label: "NCHS Data Brief 270 (sugary drinks among US adults, 2011–2014)", url: "https://www.cdc.gov/nchs/products/databriefs/db270.htm" },
  nchsSodium: { label: "NCHS Health E-Stat 124 (sodium intake of US adults, 2017–March 2020)", url: "https://www.cdc.gov/nchs/data/hestat/hestat124.htm" },
  larney: { label: "Larney et al., JAMA Psychiatry 2020 (opioids, 124 studies)", url: "https://jamanetwork.com/journals/jamapsychiatry/fullarticle/2758109" },
  peacock: { label: "Peacock et al., Addiction 2021 (cocaine, 21 cohorts)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7914269/" },
  stockings: { label: "Stockings et al., Addiction 2019 (amphetamines, 25 cohorts)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6732053/" },
  nsduh: { label: "SAMHSA National Survey on Drug Use and Health 2019 (how many have a drug use disorder)", url: "https://www.samhsa.gov/data/sites/default/files/reports/rpt29393/2019NSDUHFFRPDFWHTML/2019NSDUHFFR1PDFW090120.pdf" },
  chenhoek: { label: "Chen and Hoek, Environ Int 2020 (fine particles and deaths, 107 studies, for WHO)", url: "https://pubmed.ncbi.nlm.nih.gov/32703584/" },
  alexeeff: { label: "Alexeeff et al., J Am Heart Assoc 2021 (fine particles, heart disease and stroke, 42 studies)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7955467/" },
} satisfies Record<string, Source>;
export const SOURCES = S;

/** The share of US adults of an age and sex who smoke now (every day or some days), and who used to (NHIS 2019 microdata, weighted). */
function smokers(age: number, sex: Sex, pop: Population = US_POPULATION): { current: number; former: number } {
  const [current, former] = SMOKING_US[sex][age < 25 ? 0 : age < 45 ? 1 : age < 65 ? 2 : 3];
  return { current: Math.min(0.9, current * pop.smoking.current), former: Math.min(0.9, former * pop.smoking.former) };
}

/** Thun 2013: current and former smokers against never smokers (multivariable-adjusted, 2000–2010 cohorts). */
const SMOKING: Record<string, Record<Sex, [number, number]>> = {
  all: { F: [2.76, 1.45], M: [2.8, 1.47] },
  ihd: { F: [2.86, 1.44], M: [2.5, 1.43] },
  stroke: { F: [2.1, 1.15], M: [1.92, 1.16] },
  copd: { F: [22.35, 8.09], M: [25.61, 7.05] },
  lung: { F: [25.66, 6.7], M: [24.97, 6.75] },
};

/** GBMC 2016, all-cause deaths by BMI band (never smokers without chronic disease, first five years left out). */
const BMI_BANDS: [number, number][] = [
  [18.5, 1.51],
  [20, 1.13],
  [22.5, 1.0],
  [25, 1.0],
  [27.5, 1.07],
  [30, 1.2],
  [35, 1.45],
  [40, 1.94],
  [Infinity, 2.76],
];
/** How US adults of a sex and age are spread across those bands: [mean BMI in the band, share] (NHANES 2017–March 2020,
 * measured, weighted; scripts/health_surveys.py). */
const bmiSpread = (sex: Sex, age: number): [number, number][] => BMI_BANDS_US[sex][age < 40 ? 0 : age < 60 ? 1 : 2];
/** The kind of each band (for a state's people, below): under 18.5, 18.5–25, 25–30, 30 and over. */
const BMI_BAND_KIND = ["under", "healthy", "healthy", "healthy", "over", "over", "obese", "obese", "obese"] as const;
/** Lu 2014 (97 cohorts, 1.8 million people, BMI 20 and over): hazard ratios per 5 kg/m² higher BMI, as reported. "total":
 * adjusted for confounders (age, sex, smoking); "bp": also for blood pressure, which carries 31% of weight's excess heart
 * disease risk and 65% of its stroke risk. The hero's own blood pressure is counted on its own, so their weight counts with
 * the "bp" figure (not counting the same risk twice); the burden each factor causes uses "total", as GBD does. */
const LU: Record<string, { total: number; bp: number }> = { ihd: { total: 1.27, bp: 1.19 }, stroke: { total: 1.18, bp: 1.06 } };
/** Weight's relative risk for heart disease or stroke at a BMI (log-linear from 20, as Lu 2014 modelled it; flat below 20,
 * where it had no data; held at 50). */
const luRR = (id: string, bmi: number, mode: "total" | "bp") => LU[id][mode] ** ((Math.min(Math.max(bmi, 20), 50) - 20) / 5);
/** The same, against the average person of the hero's sex and age. */
function weightCentred(id: string, h: HeroHealth, age: number, mode: "total" | "bp"): number {
  const spread = bmiSpread(h.sex, age);
  return luRR(id, bmiOf(h), mode) / spread.reduce((s, [b, p]) => s + p * luRR(id, b, mode), 0);
}
/** PSC 2009: each 5 kg/m² higher BMI, above 25 and below it (diabetes deaths are left to getting diabetes: below). */
const BMI_PER5: Record<string, [number, number]> = {
  kidney: [1.59, 1.14],
  liver: [1.82, 0.69],
  copd: [1.2, 0.31],
  accidents: [1.19, 0.82],
  colorectal: [1.12, 0.94],
  pancreas: [1.12, 0.94],
  ovary: [1.12, 0.94],
  breast: [1.12, 0.94],
};

/** Lewington 2002: the hazard ratio for 20 mmHg lower systolic pressure, by age (40s, 50s, 60s, 70s, 80s). */
const BP_HR20: Record<string, number[]> = { ihd: [0.49, 0.5, 0.54, 0.6, 0.67], stroke: [0.36, 0.38, 0.43, 0.5, 0.67] };
/** US adults' systolic pressure: nine equal slices of each sex and age decade (20s … 80+), NHANES 2017–March 2020 (the
 * mean of up to three oscillometric readings, weighted; scripts/health_surveys.py). A relative risk is averaged over them. */
const bpSlices = (sex: Sex, age: number) => SYSTOLIC_US[sex][decade(age)];

/** PSC 2007: the hazard ratio for 1 mmol/L lower total cholesterol, for heart disease deaths, at 40–49, 50–69 and 70–89. */
const CHOL_HR = (age: number) => (age < 50 ? 0.44 : age < 70 ? 0.66 : 0.83);
/** US adults' total cholesterol (mg/dL), the same way. */
const cholSlices = (sex: Sex, age: number) => CHOLESTEROL_US[sex][decade(age)];
/** The standard deviation of all adults' slices (for a state's people, below): worked out from the slices. */
const sdOf = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
};
export const BP_SD = sdOf(Object.values(SYSTOLIC_US).flat(2));
export const CHOL_SD = sdOf(Object.values(CHOLESTEROL_US).flat(2));
const MG_PER_MMOL = 38.67;

/** Share with diabetes (diagnosed or not; CDC NDSR): 18–44, 45–64, 65 and over. */
export const diabetesShare = (age: number) => (age < 45 ? 0.048 : age < 65 ? 0.189 : 0.292);

/** Arem 2015: hazard ratios by MET-hours a week (0, under 7.5, 7.5–15, 15–22.5, 22.5–40, 40–75, 75+): all causes, and cardiovascular. */
const MET_EDGES = [0, 0.1, 7.5, 15, 22.5, 40, 75];
const MET_ALL = [1, 0.8, 0.69, 0.63, 0.61, 0.61, 0.69];
const MET_CVD = [1, 0.8, 0.67, 0.59, 0.58, 0.61, 0.71];
/** How US adults of a sex and age are spread across those bands: [mean MET-hours, share], leisure-time exercise counted as
 * Arem counts it (moderate 3 METs, vigorous 6), NHANES 2017–March 2020, weighted (scripts/health_surveys.py). */
const exerciseSpread = (sex: Sex, age: number): [number, number][] => EXERCISE_US[sex][age < 40 ? 0 : age < 60 ? 1 : 2];

/** Alcohol and dying of any cause: Zhao 2023's relative risks against lifetime non-drinkers, as reported, by grams a day
 * (fully adjusted): by sex for 1.3–25, 25–45, 45–65 and 65+ g (its table 4); for all drinkers for former and occasional
 * drinkers (its table 2: it gives no figure by sex for those). Drinks are 14 g each (a US standard drink). */
const ZHAO: Record<Sex, Record<string, number>> = {
  M: { never: 1, former: 1.26, occasional: 0.96, low: 0.94, medium: 1.01, high: 1.15, higher: 1.34 },
  F: { never: 1, former: 1.26, occasional: 0.96, low: 0.99, medium: 1.21, high: 1.34, higher: 1.61 },
};
const ZHAO_GROUP: Record<string, string> = {
  never: "a non-drinker",
  occasional: "under 1.3 g a day",
  low: "1.3–25 g a day",
  medium: "25–45 g a day",
  high: "45–65 g a day",
  higher: "65 g a day or more",
};
const zhaoGroup = (drinksPerWeek: number) => {
  const g = (drinksPerWeek * 14) / 7;
  return g <= 0 ? "never" : g < 1.3 ? "occasional" : g < 25 ? "low" : g < 45 ? "medium" : g < 65 ? "high" : "higher";
};
/** US adults' drinking, by sex (NHANES 2017–March 2020, weighted): shares in Zhao's groups, and twenty equal slices of
 * drinks a week, to average a relative risk over people. */
const drinkSlices = (sex: Sex, pop: Population) => reweighted(DRINKS_US[sex].slices, () => 1, DRINKS_US[sex].slices.map((d) => pop.drinks[drinkBand(d)]));
const DRINK_BANDS = [7, 14, 25];
const drinkBand = (d: number) => DRINK_BANDS.filter((b) => d > b).length;
/** Llamosas-Falcón 2023: cirrhosis deaths at 25, 50 and 100 g a day. */
function cirrhosis(gPerDay: number): number {
  const pts: [number, number][] = [
    [0, 1],
    [25, 2.65],
    [50, 6.83],
    [100, 16.38],
  ];
  const g = Math.min(gPerDay, 150);
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, ra] = pts[i];
    const [b, rb] = pts[i + 1];
    if (g <= b || i === pts.length - 2) return Math.exp(Math.log(ra) + ((Math.log(rb) - Math.log(ra)) * (g - a)) / (b - a));
  }
  return 1;
}

// --- Food ------------------------------------------------------------------------------------------------------------

/** Aune 2017 (non-linear): fruit and vegetables at 500 and at 800 g a day against almost none (0–40 g); no further fall above 800. */
const FRUIT_VEG: Record<string, [number, number]> = { all: [0.73, 0.69], ihd: [0.84, 0.76], stroke: [0.72, 0.67] };
const SERVING_FV = 80;
function fruitVegRR(id: string, servings: number): number {
  const [r500, r800] = FRUIT_VEG[id];
  const g = Math.min(Math.max(servings * SERVING_FV, 0), 800);
  return g <= 500 ? Math.exp((Math.log(r500) * g) / 500) : Math.exp(Math.log(r500) + ((Math.log(r800) - Math.log(r500)) * (g - 500)) / 300);
}
/** Aune 2016: each 90 g a day of whole grains (three servings), up to the 210 g where the fall stopped (seven servings). */
const WHOLE_GRAIN_90: Record<string, number> = { all: 0.83, ihd: 0.81 };
/** Each 50 g a day of processed meat: heart disease (Micha 2010) and bowel cancer (Chan 2011); counted up to 100 g a day. */
const MEAT_50: Record<string, [number, Source]> = { ihd: [1.42, S.micha], colorectal: [1.18, S.chan] };
/** Each 100 g a day of red meat (not processed): bowel cancer (Chan 2011: 1.17); counted up to 200 g a day. Micha 2010 found
 * none for heart disease (1.00 per 100 g a day). */
const RED_MEAT_100: Record<string, number> = { colorectal: 1.17 };
/** Aune 2016: each 28 g a day of nuts (a handful), all causes and heart disease; counted up to 20 g a day, past which its
 * curves show little more fall (stroke's 0.93 wasn't clear). */
const NUTS_28: Record<string, number> = { all: 0.78, ihd: 0.71 };
/** Imamura 2015: type 2 diabetes for each sugary drink a day (about 250 mL), allowing for weight (1.18 without: weight is
 * the hero's own factor); on getting diabetes. */
const SUGARY_DRINK = 1.13;
/** US adults' sugary drinks on a given day (none, one, two, three or more; NCHS 2011–2014), and how much more or less
 * than the average for their sex each age drinks (20–39, 40–59, 60 and over, by calories from them). */
const US_SUGARY: Record<Sex, [number, number][]> = {
  F: [
    [0, 0.549],
    [1, 0.273],
    [2, 0.115],
    [3.5, 0.064],
  ],
  M: [
    [0, 0.464],
    [1, 0.291],
    [2, 0.16],
    [3.5, 0.086],
  ],
};
const SUGARY_BY_AGE: Record<Sex, number[]> = { F: [1.42, 0.98, 0.49], M: [1.39, 0.96, 0.46] };

// --- Getting diabetes -------------------------------------------------------------------------------------------------

/** New cases of diagnosed diabetes a year per 1,000 adults (CDC NDSR 2020, Table 2, 2017–2018): 18–44, 45–64, 65 and over;
 * men 7.3 and women 6.6 against 6.9 for all. */
const ONSET = { ages: [[18, 45], [45, 65], [65, 85]] as [number, number][], rates: [4.3, 9.9, 8.8], sex: { F: 6.6 / 6.9, M: 7.3 / 6.9 } as Record<Sex, number> };
/** Guh 2009: type 2 diabetes overweight (BMI 25–30) and obese (30 and over) against a healthy weight; here log-linear
 * between a typical BMI in each (22.5, 27.5, 35), held at the obese figure beyond (it's the whole group's). */
const GUH: Record<Sex, [number, number]> = { F: [3.92, 12.41], M: [2.4, 6.74] };
function weightOnsetRR(sex: Sex, bmi: number): number {
  const [ow, ob] = GUH[sex];
  const b = Math.min(Math.max(bmi, 22.5), 35);
  if (b <= 27.5) return Math.exp((Math.log(ow) * (b - 22.5)) / 5);
  return Math.exp(Math.log(ow) + ((Math.log(ob) - Math.log(ow)) * (b - 27.5)) / 7.5);
}
/** Smith 2016: type 2 diabetes by MET-hours of exercise a week against none: 26% lower at 11.25 (its 150 minutes of
 * moderate exercise: it counts a minute as 4.5 METs, where Arem counts 3), 36% at 22.5, 53% at 60. */
const SMITH: [number, number][] = [
  [0, 1],
  [11.25, 0.74],
  [22.5, 0.64],
  [60, 0.47],
];
/** Smith's MET-hours count a minute of moderate exercise as 4.5 METs where Arem counts 3: ×1.5 between them. */
const SMITH_PER_AREM = 4.5 / 3;
/** Willi 2007: current and former smokers against people who don't smoke. */
const WILLI: [number, number] = [1.44, 1.23];
/** Schwingshackl 2017, non-linear: type 2 diabetes at 0, 1, 2, 3 … servings a day (whole grains 30 g; fruit and vegetables
 * 80 g); held at the last beyond. Fruit and vegetables are taken half and half. Nuts showed none (1.01). */
const SCHW = {
  wholeGrains: [1, 0.78, 0.75, 0.76],
  fruit: [1, 0.95, 0.92, 0.9, 0.9, 0.91, 0.92, 0.93],
  veg: [1, 0.96, 0.93, 0.92, 0.92, 0.92, 0.94, 0.95],
};
/** Li 2024, getting type 2 diabetes (hazard ratios, allowing for weight): 1.15 (95% CI 1.11–1.20) for each 50 g a day of
 * processed meat, 1.10 (1.06–1.15) for each 100 g a day of red meat that isn't processed. Each further amount is taken to
 * multiply the risk by the same again, up to 100 g and 200 g a day, as for bowel cancer above. */
const LI_PROCESSED_50 = 1.15;
const LI_RED_100 = 1.1;
function curve(points: number[], servings: number): number {
  const x = Math.min(Math.max(servings, 0), points.length - 1);
  const i = Math.min(Math.floor(x), points.length - 2);
  return Math.exp(Math.log(points[i]) + (Math.log(points[i + 1]) - Math.log(points[i])) * (x - i));
}
const logLinear = (pts: [number, number][], x: number) => {
  const v = Math.min(Math.max(x, pts[0][0]), pts[pts.length - 1][0]);
  let i = 0;
  while (i < pts.length - 2 && v > pts[i + 1][0]) i++;
  const [a, ra] = pts[i];
  const [c, rc] = pts[i + 1];
  return Math.exp(Math.log(ra) + ((Math.log(rc) - Math.log(ra)) * (v - a)) / (c - a));
};

// --- Salt ---------------------------------------------------------------------------------------------------------------

/** He 2013 (34 randomised trials of at least four weeks): 75 mmol (1.7 g) a day less sodium lowered systolic pressure by
 * 4.18 mmHg; 5.39 in people with high blood pressure, 2.42 in others. Salt's effect on deaths is through blood pressure
 * (Lewington, above): the hero's pressure already includes their salt, so changing salt moves their pressure. */
const SALT_TRIALS = { grams: 1.725, all: 4.18, high: 5.39, normal: 2.42 };
/** WHO's limit (2 g of sodium, 5 g of salt, a day), and US adults' average (2017–March 2020). */
export const SODIUM_GUIDELINE = 2;
export const US_SODIUM: Record<Sex, number> = { F: 2.95, M: 4.02 };
/** How many mmHg each gram of sodium a day adds: for someone with this systolic pressure, or for everyone on average. */
export const saltSlope = (systolic?: number) => (systolic === undefined ? SALT_TRIALS.all : systolic >= 140 ? SALT_TRIALS.high : SALT_TRIALS.normal) / SALT_TRIALS.grams;
/** The hero eating this much sodium instead, with their blood pressure moved as the trials found. */
export function withSodium(h: HeroHealth, sodium: number, slope = saltSlope(h.systolic)): HeroHealth {
  return { ...h, sodium, systolic: Math.round((h.systolic - slope * (h.sodium - sodium)) * 10) / 10 };
}
export const SALT_SOURCES = [S.he13, S.nchsSodium];
/** What US adults eat, as NCI published it (Usual Dietary Intakes, NHANES 2007–2010; scripts/health_surveys.py): the mean
 * and the 5th, 10th, 25th, 50th, 75th, 90th and 95th percentiles of usual intake, by sex and age (19–30, 31–50, 51–70,
 * 71+). Fruit and vegetables in cup-equivalents (two servings each); whole grains in ounce-equivalents (a serving each);
 * meat (not cured) and cured meat in ounce-equivalents (28.35 g each); nuts and seeds in ounce-equivalents (14.2 g each). */
const nciBand = (age: number) => (age < 31 ? 0 : age < 51 ? 1 : age < 71 ? 2 : 3);
const PCT = [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95];
/** A published distribution's value at a share p (straight lines between its percentiles; held at the 5th and 95th beyond). */
function quantileAt(row: number[], p: number): number {
  const q = row.slice(1);
  if (p <= PCT[0]) return q[0];
  if (p >= PCT[6]) return q[6];
  const i = PCT.findIndex((x, j) => p >= x && p <= PCT[j + 1]);
  return q[i] + ((q[i + 1] - q[i]) * (p - PCT[i])) / (PCT[i + 1] - PCT[i]);
}
/** A relative risk averaged over people, from their published percentiles: two hundred equal slices. `scale` turns the
 * table's unit into the model's; with `plus`, two distributions added slice by slice (fruit and vegetables). */
function averageOverDiet(food: string, sex: Sex, age: number, scale: number, f: (x: number) => number, plus?: string, times = 1): number {
  const row = DIET_US[food][sex][nciBand(age)];
  const extra = plus ? DIET_US[plus][sex][nciBand(age)] : null;
  let sum = 0;
  for (let i = 0; i < 200; i++) {
    const p = (i + 0.5) / 200;
    sum += f(scale * times * (quantileAt(row, p) + (extra ? quantileAt(extra, p) : 0)));
  }
  return sum / 200;
}

// --- Drugs -------------------------------------------------------------------------------------------------------------

/** Regular or problematic users of a drug against everyone of the same age and sex (standardised mortality ratios, pooled
 * from cohort studies): all causes, overdoses, other accidents, suicide, heart disease and stroke, liver disease. */
export interface Drug {
  id: string;
  name: string;
  smr: { all: number; overdose?: number; injury: number; suicide: number; heart?: number; liver?: number };
  /** The share of US adults with a use disorder for it (%), by age (15–29, 30–49, 50–59, 60–69, 70+): SAMHSA's totals for
   * 2019 (opioids 1.6 million; methamphetamine about 1 million; cocaine 0.37% of adults, 2018–2019) spread over ages and
   * sexes as WHO's years lived with each disorder are. */
  share: Record<Sex, number[]>;
  source: Source;
}
export const DRUGS: Drug[] = [
  {
    id: "opioids",
    name: "Opioids (heroin, fentanyl, or painkillers not as prescribed)",
    smr: { all: 10.03, overdose: 58.43, injury: 6.85, suicide: 7.93, heart: 4.45, liver: 8.6 },
    share: { F: [0.816, 0.884, 0.507, 0.162, 0.041], M: [1.007, 0.873, 0.327, 0.097, 0.02] },
    source: S.larney,
  },
  {
    id: "cocaine",
    name: "Cocaine or crack",
    // No pooled figure for overdoses (too few studies): the accident figure stands for them, so likely too low.
    smr: { all: 6.13, injury: 6.36, suicide: 6.26 },
    share: { F: [0.448, 0.309, 0.139, 0.064, 0.032], M: [0.896, 0.604, 0.28, 0.126, 0.05] },
    source: S.peacock,
  },
  {
    id: "meth",
    name: "Methamphetamine or other amphetamines",
    smr: { all: 6.83, overdose: 24.7, injury: 5.12, suicide: 12.2, heart: 5.12 },
    share: { F: [0.982, 0.327, 0.083, 0.039, 0.012], M: [1.097, 0.406, 0.092, 0.049, 0.018] },
    source: S.stockings,
  },
];
const drugOf = (h: HeroHealth) => DRUGS.find((d) => d.id === h.drugs) ?? null;
const whoBand = (age: number) => (age < 30 ? 0 : age < 50 ? 1 : age < 60 ? 2 : age < 70 ? 3 : 4);
/** The share of accidental deaths that are poisonings, nearly all drug overdoses (CDC WONDER 2019: X40–X49 of V01–X59),
 * by age (15–24, 25–34 … 85+). */
const POISONING_SHARE: Record<Sex, number[]> = { F: [0.38, 0.66, 0.7, 0.65, 0.51, 0.15, 0.03, 0.01], M: [0.37, 0.63, 0.66, 0.58, 0.46, 0.19, 0.03, 0.01] };
/** A drug's mortality ratio for an outcome at an age (null: the studies didn't measure it). */
function drugSMR(d: Drug, id: string, sex: Sex, age: number): number | null {
  if (id === "all") return d.smr.all;
  if (id === "suicide") return d.smr.suicide;
  if (id === "ihd" || id === "stroke") return d.smr.heart ?? null;
  if (id === "liver") return d.smr.liver ?? null;
  if (id === "accidents") {
    const share = POISONING_SHARE[sex][Math.min(7, Math.max(0, Math.floor((age - 15) / 10)))];
    return share * (d.smr.overdose ?? d.smr.injury) + (1 - share) * d.smr.injury;
  }
  return null;
}

// --- Air ---------------------------------------------------------------------------------------------------------------

/** Each 10 µg/m³ more fine particles (PM2.5) over years: deaths from natural causes (Chen and Hoek 2020, for WHO's 2021
 * guidelines), heart disease and stroke deaths (Alexeeff 2021). */
const PM_10: Record<string, [number, Source]> = { all: [1.08, S.chenhoek], ihd: [1.23, S.alexeeff], stroke: [1.24, S.alexeeff] };
/** Where US people live, 2019 (CDC tracking network, EPA's model by county, weighted by population): the average and the
 * spread between counties (public/health/baseline.json has each state's). */
export const AIR_US = 8.14;
const AIR_SD = 1.39;
/** WHO's 2021 guideline for the yearly average. */
export const AIR_GUIDELINE = 5;

const decade = (age: number) => Math.min(6, Math.max(0, Math.floor((age - 20) / 10)));
const ageBand5 = (age: number) => Math.min(4, Math.max(0, Math.floor((age - 40) / 10)));
const fmt = (x: number) => (x >= 10 ? x.toFixed(0) : x.toFixed(1));

/** The expected value of exp(b·X) for X normal(μ, σ): to average a log-linear relative risk over people (air pollution). */
const logNormalMean = (b: number, mu: number, sd: number) => Math.exp(b * mu + (b * b * sd * sd) / 2);

// --- A population other than the whole country ---------------------------------------------------------------------------

/** How a population (a US state) differs from the whole country in its risk factors, for centring each relative risk on
 * that population's average instead (lib/health/burden.ts builds it from the state's BRFSS shares, air and overdose deaths):
 * multipliers on the US shares and spreads, or shifts in a mean. */
export interface Population {
  smoking: { current: number; former: number };
  /** On the nine BMI bands. */
  bmi: number[];
  /** On Arem's seven exercise bands. */
  met: number[];
  /** Added to the mean systolic pressure (mmHg) and total cholesterol (mg/dL). */
  systolic: number;
  cholesterol: number;
  /** On the share with diabetes. */
  diabetes: number;
  /** On four bands of drinks a week (up to 7, 7–14, 14–25, over 25). */
  drinks: number[];
  /** On the mean servings of fruit and vegetables. */
  fruitVeg: number;
  /** The mean PM2.5 where people live (µg/m³). */
  pm25: number;
  /** On the shares with a drug use disorder. */
  drugs: number;
}
export const US_POPULATION: Population = {
  smoking: { current: 1, former: 1 },
  bmi: BMI_BAND_KIND.map(() => 1),
  met: [1, 1, 1, 1, 1, 1, 1],
  systolic: 0,
  cholesterol: 0,
  diabetes: 1,
  drinks: [1, 1, 1, 1],
  fruitVeg: 1,
  pm25: AIR_US,
  drugs: 1,
};
/** A spread's shares times a population's multipliers, adding up to 1 again. */
function reweighted<T>(spread: readonly T[], share: (x: T) => number, by: readonly number[]): number[] {
  const w = spread.map((x, i) => share(x) * (by[i] ?? 1));
  const total = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / total);
}
const bmiShares = (sex: Sex, age: number, pop: Population) => reweighted(bmiSpread(sex, age), ([, p]) => p, pop.bmi);
const metShares = (sex: Sex, age: number, pop: Population) => reweighted(exerciseSpread(sex, age), ([, p]) => p, pop.met);

/** A state's people (public/health/states.json, and baseline.json's places.people): the country's shares (BRFSS, as
 * "exposure:" keys in %, and PM2.5), each state's shares against them (age-standardised; pm25 in µg/m³), how many have
 * diabetes against the country, and overdose deaths against the country's. */
export interface PlacePeople {
  us: Record<string, number>;
  exposures?: Record<string, Record<string, number>>;
  diabetes?: Record<string, number>;
  overdose?: Record<string, number>;
}

/** A state's risk factors as a Population, so the risk model centres on its people instead of the country's: its BRFSS shares against the country's (age-standardised) turned into multipliers on the model's US spreads
 * (smoking, weight bands, exercise bands, heavy drinking) or shifts in a mean (blood pressure and cholesterol, moved so the
 * share over the line moves as the share told it's high does), its share with diabetes, its fruit and vegetables, its air,
 * and its overdose deaths standing in for drug use. Salt, whole grains, nuts, meat and sugary drinks have no state figures. */
export function populationFrom(d: PlacePeople, state: string): Population {
  const x = (key: string) => d.exposures?.[key]?.[state] ?? 1;
  const us = (key: string) => (d.us[`exposure:${key}`] ?? 0) / 100;
  const bands = (keys: string[]) => {
    const now = keys.map(us);
    const here = keys.map((k, i) => now[i] * x(k));
    // The group left over (healthy weight; some exercise) is what's left of 100%.
    const rest = Math.max(0.05, 1 - here.reduce((a, v) => a + v, 0)) / Math.max(0.05, 1 - now.reduce((a, v) => a + v, 0));
    return [...keys.map(x), rest];
  };
  const [under, over, obese, healthy] = bands(["underweight", "overweight", "obese"]);
  const [inactive, active, some] = bands(["inactive", "active"]);
  const shift = (key: string, sd: number) => {
    const p = us(key);
    return p > 0 ? sd * (normalQuantile(Math.min(0.95, p * x(key))) - normalQuantile(p)) : 0;
  };
  // BRFSS's heavy drinking (over 14 drinks a week for men, 7 for women) is about the top two bands of drinks a week.
  const bandShares = [0, 1, 2, 3].map((k) => (["F", "M"] as Sex[]).reduce((a, sx) => a + DRINKS_US[sx].slices.filter((dw) => drinkBand(dw) === k).length / 40, 0));
  const heavyNow = bandShares[2] + bandShares[3];
  const heavy = x("heavydrink");
  const eatsDaily = (k: string, r: number) => 1 - us(k) * r;
  return {
    smoking: { current: x("smoking"), former: x("former") },
    bmi: BMI_BAND_KIND.map((k) => (k === "under" ? under : k === "healthy" ? healthy : k === "over" ? over : obese)),
    met: [inactive, some, active, active, active, active, active],
    systolic: shift("highbp", BP_SD),
    cholesterol: shift("highchol", CHOL_SD),
    diabetes: d.diabetes?.[state] ?? 1,
    drinks: [0, 1, 2, 3].map((i) => (i === 0 ? Math.max(0.05, 1 - bandShares[1] - heavyNow * heavy) / Math.max(1e-9, bandShares[0]) : i === 1 ? 1 : heavy)),
    fruitVeg: (eatsDaily("lowfruit", x("lowfruit")) + eatsDaily("lowveg", x("lowveg"))) / (eatsDaily("lowfruit", 1) + eatsDaily("lowveg", 1)),
    pm25: d.exposures?.pm25?.[state] ?? d.us["exposure:pm25"] ?? AIR_US,
    drugs: d.overdose?.[state] ?? 1,
  };
}

/** A state's people as a Population (the country's when no state is chosen or its figures aren't known). */
const popCache = new WeakMap<Baseline, Map<string, Population>>();
export function placePopulation(b: Baseline, place: string): Population {
  const people = b.places?.people;
  if (!place || !people?.exposures) return US_POPULATION;
  const cache = popCache.get(b) ?? new Map<string, Population>();
  popCache.set(b, cache);
  let pop = cache.get(place);
  if (!pop) {
    pop = populationFrom(people, place);
    cache.set(place, pop);
  }
  return pop;
}

/** How much of a state's difference from the country its people's habits explain: the state's rate against the country's
 * (`observed`), what its people's smoking, weight, exercise, blood pressure, cholesterol, diabetes, drinking, fruit and
 * vegetables, drugs and air alone would make it (`explained`: each factor's average relative risk among them against
 * among all Americans, multiplied), and what's left for the place itself (`left`: observed over explained, kept between 1
 * and observed, so habits can explain none to all of a state's difference, but not more and not the other way). The
 * hero's own habits are measured against the average American, so the hero's rate is the country's times those times
 * `left`, and how the state's people live isn't counted on top of how the hero lives. */
export interface PlaceShare {
  observed: number;
  explained: number;
  left: number;
}
const shareCache = new WeakMap<Baseline, Map<string, PlaceShare>>();
export function placeShare(b: Baseline, o: Outcome, h: HeroHealth, age: number): PlaceShare {
  const observed = placeRatio(b, o, h);
  const pop = placePopulation(b, h.place);
  if (pop === US_POPULATION) return { observed, explained: 1, left: observed };
  const key = `${h.place}|${h.sex}|${o.id}|${Math.floor(age)}`;
  const cache = shareCache.get(b) ?? new Map<string, PlaceShare>();
  shareCache.set(b, cache);
  const hit = cache.get(key);
  if (hit) return hit;
  // The same (typical) person against each population; with diabetes held at each population's own share.
  const ref = { ...typicalHero(h.sex, Math.floor(age)), diabetes: false };
  const p = diabetesShare(age);
  const product = (x: Population) =>
    effects(o, ref, age, { hero: 0, like: Math.min(0.9, p * x.diabetes) }, x)
      // Diabetes deaths: the diabetes factor is how they're shared out, not how many; they go with how many have it.
      .filter((e) => !(o.id === "diabetes" && e.factor === "Diabetes"))
      .reduce((m, e) => m * e.rr, 1);
  const explained = (product(US_POPULATION) / product(pop)) * (o.id === "diabetes" ? pop.diabetes : 1);
  const left = Math.min(Math.max(1, observed), Math.max(Math.min(1, observed), observed / explained));
  const out = { observed, explained, left };
  cache.set(key, out);
  return out;
}

/** The chance a hero has diabetes at an age, and the chance someone with their weight, exercise, smoking and food would
 * (whose relative risks already carry what those do through diabetes). */
export interface DiabetesState {
  hero: number;
  like: number;
}

/** Each factor's effect on an outcome for this hero, against the average person of the same age and sex; `state`, the
 * chance they have diabetes by then (by default, as they are now). */
export function effects(o: Outcome, h: HeroHealth, age = h.age, given?: DiabetesState, pop: Population = US_POPULATION, weight: "bp" | "total" = "bp"): Effect[] {
  const out: Effect[] = [];
  const add = (factor: string, value: string, rr: number, source: Source) => {
    if (Number.isFinite(rr) && Math.abs(Math.log(rr)) > 0.005) out.push({ factor, value, rr, source });
  };
  const sex = h.sex;
  // Smoking.
  const sm = SMOKING[o.id];
  if (sm) {
    const [cur, form] = sm[sex];
    const share = smokers(age, sex, pop);
    const avg = 1 + share.current * (cur - 1) + share.former * (form - 1);
    const mine = h.smoking === "current" ? cur : h.smoking === "former" ? form : 1;
    add("Smoking", h.smoking === "current" ? "Smokes" : h.smoking === "former" ? "Used to smoke" : "Never smoked", mine / avg, S.thun);
  }
  // Weight.
  const bmi = bmiOf(h);
  const spread = bmiSpread(sex, age);
  const shares = bmiShares(sex, age, pop);
  const overBmi = (rr: (b: number) => number) => shares.reduce((s, p, i) => s + p * rr(spread[i][0]), 0);
  if (o.id === "all") {
    const band = (b: number) => BMI_BANDS.find(([top]) => b < top)![1];
    add("Weight", `BMI ${fmt(bmi)}`, band(bmi) / overBmi(band), S.gbmc);
  } else if (LU[o.id]) {
    const rr = (b: number) => luRR(o.id, b, weight);
    add("Weight", `BMI ${fmt(bmi)}${weight === "bp" ? " (apart from its effect through blood pressure, counted with blood pressure)" : ""}`, rr(bmi) / overBmi(rr), S.lu14);
  } else if (BMI_PER5[o.id] && !(o.id === "breast" && age < 50)) {
    const [up, down] = BMI_PER5[o.id];
    const rr = (b: number) => (b >= 25 ? up ** ((Math.min(b, 50) - 25) / 5) : down ** ((Math.max(b, 15) - 25) / 5));
    add("Weight", `BMI ${fmt(bmi)}`, rr(bmi) / overBmi(rr), S.psc09);
  }
  // Blood pressure and cholesterol (heart disease and stroke; their effect is strongest in middle age).
  if (BP_HR20[o.id]) {
    const beta = -Math.log(BP_HR20[o.id][ageBand5(age)]) / 20;
    const mine = Math.exp(beta * h.systolic);
    const avg = bpSlices(sex, age).reduce((a, x) => a + Math.exp(beta * (x + pop.systolic)), 0) / 9;
    add("Blood pressure", `${Math.round(h.systolic)} mmHg`, mine / avg, S.lewington);
  }
  if (o.id === "ihd") {
    const beta = -Math.log(CHOL_HR(age)) / MG_PER_MMOL;
    const avg = cholSlices(sex, age).reduce((a, x) => a + Math.exp(beta * (x + pop.cholesterol)), 0) / 9;
    add("Cholesterol", `${Math.round(h.cholesterol)} mg/dL`, Math.exp(beta * h.cholesterol) / avg, S.psc07);
  }
  // Diabetes: against someone like them (their weight, habits and food's own relative risks already carry the diabetes
  // those bring), so what counts is whether they have it, and any more chance of getting it (sugary drinks) than that.
  const p = Math.min(0.9, diabetesShare(age) * pop.diabetes);
  const state = given ?? (["ihd", "stroke", "all", "diabetes"].includes(o.id) ? currentDiabetes(h, age, pop) : { hero: h.diabetes ? 1 : 0, like: p });
  const label = state.hero >= 1 ? "Has diabetes" : state.hero <= 0 ? "No diabetes" : `A ${Math.round(100 * state.hero)}% chance of having diabetes by then`;
  const dm = (rr: number, source: Source) => add("Diabetes", label, (1 + state.hero * (rr - 1)) / (1 + state.like * (rr - 1)), source);
  if (o.id === "ihd") dm(2.0, S.erfc10);
  if (o.id === "stroke") dm(2.0, S.erfc10);
  if (o.id === "all") dm(1.8, S.erfc11);
  // Deaths from diabetes happen only in people who have it (diagnosed or not): the rate among them is everyone's ÷ the share
  // with it, and the hero's is that times their chance of having it by then.
  if (o.id === "diabetes") add("Diabetes", `${label} (deaths from diabetes happen only in people who have it)`, state.hero / p, S.ndsr);
  if (o.id === "getdiabetes") onsetEffects(h, age, add, pop);
  // Exercise.
  const met = (h.exercise / 60) * 3;
  const metBand = (m: number) => MET_EDGES.reduce((k, edge, i) => (m >= edge ? i : k), 0);
  const metRR = o.id === "all" ? MET_ALL : o.id === "ihd" || o.id === "stroke" ? MET_CVD : null;
  if (metRR) {
    const avg = metShares(sex, age, pop).reduce((s, share, i) => s + share * metRR[i], 0);
    add("Exercise", `${Math.round(h.exercise)} min a week`, metRR[metBand(met)] / avg, S.arem);
  }
  // Alcohol.
  const g = h.drinks * 14;
  const overDrinks = (f: (drinksPerWeek: number) => number) => {
    const w = drinkSlices(sex, pop);
    return DRINKS_US[sex].slices.reduce((s, d, i) => s + w[i] * f(d), 0);
  };
  if (o.id === "all") {
    const zhao = ZHAO[sex];
    const avg = Object.entries(DRINKS_US[sex].zhao).reduce((s, [group, share]) => s + share * zhao[group], 0);
    const group = zhaoGroup(h.drinks);
    add("Alcohol", `${h.drinks} drinks a week (${group === "never" ? "counted as never having drunk" : `${ZHAO_GROUP[group]}`})`, zhao[group] / avg, S.zhao23);
  }
  if (o.id === "stroke") add("Alcohol", `${h.drinks} drinks a week`, 1.14 ** (g / 100) / overDrinks((d) => 1.14 ** ((d * 14) / 100)), S.wood);
  if (o.id === "breast") add("Alcohol", `${h.drinks} drinks a week`, 1.071 ** (g / 7 / 10) / overDrinks((d) => 1.071 ** ((d * 14) / 7 / 10)), S.hamajima);
  if (o.id === "liver") add("Alcohol", `${h.drinks} drinks a week`, cirrhosis(g / 7) / overDrinks((d) => cirrhosis((d * 14) / 7)), S.llamosas);
  // Family history.
  if (o.id === "ihd") {
    const rr = sex === "M" ? 2.0 : 1.7;
    add("Family", h.family.heart ? "A parent with early heart disease (against none)" : "No early heart disease in parents", h.family.heart ? rr : 1, S.lloydjones);
  }
  if (o.id === "breast" && !h.genes.brca1 && !h.genes.brca2) {
    const rr = [1, 1.8, 2.93, 3.9][Math.min(3, h.family.breast)];
    add("Family", h.family.breast ? `${h.family.breast} close ${h.family.breast === 1 ? "relative" : "relatives"} with breast cancer (against none)` : "No close relatives with breast cancer", rr, S.cghfbc);
  }
  if (o.id === "colorectal") add("Family", h.family.colorectal ? "A parent or sibling with bowel cancer (against none)" : "No close relatives with bowel cancer", h.family.colorectal ? 2.24 : 1, S.butterworth);
  if (o.id === "prostate") {
    const rr = [1, 2.48, 4.39][Math.min(2, h.family.prostate)];
    add("Family", h.family.prostate ? `${h.family.prostate === 1 ? "Father or brother" : "Two or more close relatives"} with prostate cancer (against none)` : "No close relatives with prostate cancer", rr, S.kicinski);
  }
  // Food.
  if (FRUIT_VEG[o.id]) {
    const avg = averageOverDiet("fruit", sex, age, 2, (x) => fruitVegRR(o.id, x), "vegetables", pop.fruitVeg);
    add("Fruit and vegetables", `${fmtServings(h.fruitVeg)} a day`, fruitVegRR(o.id, h.fruitVeg) / avg, S.aune17);
  }
  if (WHOLE_GRAIN_90[o.id]) {
    const rr = (x: number) => WHOLE_GRAIN_90[o.id] ** (Math.min(x, 7) / 3);
    add("Whole grains", `${fmtServings(h.wholeGrains)} a day`, rr(h.wholeGrains) / averageOverDiet("wholeGrains", sex, age, 1, rr), S.aune16);
  }
  if (MEAT_50[o.id]) {
    const [per50, source] = MEAT_50[o.id];
    const rr = (gPerDay: number) => per50 ** (Math.min(gPerDay, 100) / 50);
    add("Processed meat", `${fmtServings(h.processedMeat)} a week`, rr((h.processedMeat * 50) / 7) / averageOverDiet("curedMeat", sex, age, 28.35, rr), source);
  }
  if (RED_MEAT_100[o.id]) {
    const rr = (gPerDay: number) => RED_MEAT_100[o.id] ** (Math.min(gPerDay, 200) / 100);
    add("Red meat", `${fmtServings(h.redMeat)} a week`, rr((h.redMeat * 100) / 7) / averageOverDiet("meat", sex, age, 28.35, rr), S.chan);
  }
  if (NUTS_28[o.id]) {
    const rr = (gPerDay: number) => NUTS_28[o.id] ** (Math.min(gPerDay, 20) / 28);
    add("Nuts", `${h.nuts} ${h.nuts === 1 ? "handful" : "handfuls"} a week`, rr((h.nuts * 28) / 7) / averageOverDiet("nuts", sex, age, 14.2, rr), S.aune16nuts);
  }
  // Drugs (regular or problematic use).
  const smrs = DRUGS.map((d) => [d, drugSMR(d, o.id, sex, age)] as const).filter((x): x is readonly [Drug, number] => x[1] !== null);
  if (smrs.length) {
    const band = whoBand(age);
    const avg = 1 + smrs.reduce((s, [d, smr]) => s + ((d.share[sex][band] * pop.drugs) / 100) * (smr - 1), 0);
    const mine = drugOf(h);
    const smr = mine ? smrs.find(([d]) => d.id === mine.id)?.[1] : undefined;
    const value = !mine ? "Doesn't use these drugs" : `Uses ${mine.name.toLowerCase()} regularly${smr === undefined ? " (its studies have no figure for this cause)" : ""}`;
    add("Drugs", value, (smr ?? 1) / avg, smr !== undefined && mine ? mine.source : S.nsduh);
  }
  // Air.
  if (PM_10[o.id]) {
    const [per10, source] = PM_10[o.id];
    const beta = Math.log(per10) / 10;
    add("Air pollution", `${fmt(h.pm25)} µg/m³ of fine particles (PM2.5)`, Math.exp(beta * Math.min(h.pm25, 60)) / logNormalMean(beta, pop.pm25, AIR_SD), source);
  }
  return out;
}

const fmtServings = (x: number) => `${Number.isInteger(x) ? x : x.toFixed(1)} ${x === 1 ? "serving" : "servings"}`;

/** What raises or lowers the yearly chance of getting diabetes, each against the average person of the same age and sex. */
function onsetEffects(h: HeroHealth, age: number, add: (factor: string, value: string, rr: number, source: Source) => void, pop: Population = US_POPULATION) {
  const sex = h.sex;
  const bmi = bmiOf(h);
  const spread = bmiSpread(sex, age);
  add("Weight", `BMI ${fmt(bmi)}`, weightOnsetRR(sex, bmi) / bmiShares(sex, age, pop).reduce((s, p, i) => s + p * weightOnsetRR(sex, spread[i][0]), 0), S.guh);
  const bands = exerciseSpread(sex, age);
  add("Exercise", `${Math.round(h.exercise)} min a week`, logLinear(SMITH, (h.exercise / 60) * 4.5) / metShares(sex, age, pop).reduce((s, share, i) => s + share * logLinear(SMITH, bands[i][0] * SMITH_PER_AREM), 0), S.smith16);
  const sm = smokers(age, sex, pop);
  add("Smoking", h.smoking === "current" ? "Smokes" : h.smoking === "former" ? "Used to smoke" : "Never smoked", (h.smoking === "current" ? WILLI[0] : h.smoking === "former" ? WILLI[1] : 1) / (1 + sm.current * (WILLI[0] - 1) + sm.former * (WILLI[1] - 1)), S.willi);
  const k = SUGARY_BY_AGE[sex][age < 40 ? 0 : age < 60 ? 1 : 2];
  add("Sugary drinks", `${h.sugaryDrinks} a day`, SUGARY_DRINK ** Math.min(h.sugaryDrinks, 10) / US_SUGARY[sex].reduce((s, [n, p]) => s + p * SUGARY_DRINK ** (n * k), 0), S.imamura);
  const fv = (x: number) => curve(SCHW.fruit, x / 2) * curve(SCHW.veg, x / 2);
  add("Fruit and vegetables", `${fmtServings(h.fruitVeg)} a day`, fv(h.fruitVeg) / averageOverDiet("fruit", sex, age, 2, fv, "vegetables", pop.fruitVeg), S.schwingshackl);
  const wg = (x: number) => curve(SCHW.wholeGrains, x);
  add("Whole grains", `${fmtServings(h.wholeGrains)} a day`, wg(h.wholeGrains) / averageOverDiet("wholeGrains", sex, age, 1, wg), S.schwingshackl);
  const pm = (g: number) => LI_PROCESSED_50 ** (Math.min(g, 100) / 50);
  add("Processed meat", `${fmtServings(h.processedMeat)} a week`, pm((h.processedMeat * 50) / 7) / averageOverDiet("curedMeat", sex, age, 28.35, pm), S.li24);
  const rm = (g: number) => LI_RED_100 ** (Math.min(g, 200) / 100);
  add("Red meat", `${fmtServings(h.redMeat)} a week`, rm((h.redMeat * 100) / 7) / averageOverDiet("meat", sex, age, 28.35, rm), S.li24);
}

export const ONSET_OUTCOME = () => OUTCOMES.find((o) => o.id === "getdiabetes")!;
/** The average person's yearly chance (as a rate) of being found to have diabetes at an age. */
export const onsetRate = (sex: Sex, age: number) => (age < 18 ? 0 : rateAt(ONSET.ages, ONSET.rates.map((r) => r * ONSET.sex[sex]), 1000, age, false));
/** How many times the average person's yearly chance of getting diabetes the hero's is, with sugary drinks and without
 * (the rest are factors whose own relative risks carry their effect through diabetes). */
function onsetMultiplier(h: HeroHealth, age: number, pop: Population = US_POPULATION): { all: number; like: number } {
  const fx = effects(ONSET_OUTCOME(), h, age, undefined, pop);
  const all = fx.reduce((x, e) => x * e.rr, 1);
  const sugary = fx.find((e) => e.factor === "Sugary drinks")?.rr ?? 1;
  return { all, like: all / sugary };
}
const withOdds = (p: number, k: number) => (k * p) / (1 - p + k * p);
/** As they are now: whether the hero has diabetes, and how many people like them would. */
function currentDiabetes(h: HeroHealth, age: number, pop: Population = US_POPULATION): DiabetesState {
  return { hero: h.diabetes ? 1 : 0, like: withOdds(Math.min(0.9, diabetesShare(age) * pop.diabetes), onsetMultiplier(h, age, pop).like) };
}

/** The chance the hero has diabetes at each age from now (whole years from their age), and someone like them's: each year,
 * those without it get it at their yearly rate, and those with it die 1.8 times as often (ERFC 2011). */
const pathCache = new WeakMap<HeroHealth, { b: Baseline; path: DiabetesState[] }>();
function diabetesPath(b: Baseline, h: HeroHealth): DiabetesState[] {
  const hit = pathCache.get(h);
  if (hit && hit.b === b) return hit.path;
  const all = OUTCOMES.find((o) => o.id === "all")!;
  const onset = ONSET_OUTCOME();
  const start = currentDiabetes(h, h.age);
  let [w, n] = [start.hero, 1 - start.hero];
  let [lw, ln] = [start.like, 1 - start.like];
  const path: DiabetesState[] = [];
  for (let a = h.age; a < 111; a++) {
    path.push({ hero: w / Math.max(1e-12, w + n), like: lw / Math.max(1e-12, lw + ln) });
    const age = a + 0.5;
    const m = onsetMultiplier(h, age);
    const base = onsetRate(h.sex, age) * placeShare(b, onset, h, age).left;
    const r = baseRate(b, all, h.sex, age) / (1 + 0.8 * diabetesShare(age));
    const step = (with_: number, without: number, inc: number): [number, number] => [with_ * Math.exp(-1.8 * r) + without * Math.exp(-r) * (1 - Math.exp(-inc)), without * Math.exp(-r) * Math.exp(-inc)];
    [w, n] = step(w, n, base * m.all);
    [lw, ln] = step(lw, ln, base * m.like);
  }
  pathCache.set(h, { b, path });
  return path;
}
/** The chance the hero has diabetes at an age (as they are now, for this year). */
export function diabetesState(b: Baseline, h: HeroHealth, age: number): DiabetesState {
  const path = diabetesPath(b, h);
  return path[Math.min(path.length - 1, Math.max(0, Math.floor(age - h.age)))];
}

/** BRCA1 and BRCA2 carriers' own yearly rates of breast and ovarian cancer, per 1,000 women, by age decade (20s … 70s):
 * fitted to Kuchenbaecker 2017 (breast cancer by 80: 72% and 69%; ovarian 44% and 17%; breast cancer peaking at 28 per
 * 1,000 a year in BRCA1 carriers' 40s and 31 in BRCA2 carriers' 50s). */
const CARRIER: Record<"brca1" | "brca2", Record<"breast" | "ovary", number[]>> = {
  brca1: { breast: [4, 24, 28, 27, 23, 21], ovary: [0, 2, 12, 16, 15, 13] },
  brca2: { breast: [1, 10, 24, 31, 26, 25], ovary: [0, 0, 2, 5, 6, 5.6] },
};

function carrierRate(h: HeroHealth, o: Outcome, age: number): number | null {
  if (h.sex !== "F" || (o.id !== "breast" && o.id !== "ovary")) return null;
  const gene = h.genes.brca1 ? "brca1" : h.genes.brca2 ? "brca2" : null;
  if (!gene) return null;
  if (age < 20) return 0;
  return CARRIER[gene][o.id as "breast" | "ovary"][Math.min(5, Math.floor((age - 20) / 10))] / 1000;
}

// --- Putting it together ---------------------------------------------------------------------------------------------

/** The average person's yearly rate (per person) of an outcome at an age. */
export function baseRate(b: Baseline, o: Outcome, sex: Sex, age: number): number {
  if (o.kind === "onset") return onsetRate(sex, age);
  const table = o.kind === "death" ? b.deaths : b.cancers;
  const rates = table.rates[o.base]?.[sex];
  if (!rates) return 0;
  return rateAt(table.ages, rates, b.per, age, o.kind === "death");
}

/** The hero's yearly rate of an outcome at an age (their factors held as they are now), and the relative risk against the average. */
export function heroRate(b: Baseline, o: Outcome, h: HeroHealth, age: number): { rate: number; rr: number } {
  if (o.id === "all") return allCause(b, h, age);
  const base = baseRate(b, o, h.sex, age);
  if (o.kind === "onset" && h.diabetes) return { rate: 0, rr: 0 };
  const rr = effects(o, h, age, diabetesState(b, h, age)).reduce((x, e) => x * e.rr, 1) * placeShare(b, o, h, age).left;
  const carrier = carrierRate(h, o, age);
  if (carrier !== null) return { rate: carrier * rr, rr: base > 0 ? (carrier * rr) / base : 1 };
  const rate = base * rr + (o.id === "accidents" ? jobExtra(h, age) : 0);
  return { rate, rr: base > 0 ? rate / base : rr };
}

// --- Where they live and what they do ------------------------------------------------------------------------------

/** What a job adds to the yearly chance of dying in an accident: its fatal work injury rate (per 100,000 full-time workers,
 * US Bureau of Labor Statistics, Census of Fatal Occupational Injuries) over the average worker's 3.5. Most jobs are taken as
 * the average worker's: the BLS publishes rates for the riskiest. Not working is taken the same way (its absence of work
 * injuries is small next to everything else). */
export interface Job {
  id: string;
  name: string;
  /** Fatal work injuries a year per 100,000 full-time workers. */
  rate: number;
  year: number;
  source: Source;
}

const BLS_2023 = { label: "US Bureau of Labor Statistics, Census of Fatal Occupational Injuries 2023", url: "https://www.bls.gov/opub/ted/2025/fatal-work-injuries-fell-in-2023.htm" };
const BLS_HIGH = { label: "US Bureau of Labor Statistics, occupations with high fatal work injury rates, 2023", url: "https://www.bls.gov/charts/census-of-fatal-occupational-injuries/civilian-occupations-with-high-fatal-work-injury-rates.htm" };
export const AVERAGE_WORKER = 3.5;
export const JOBS: Job[] = [
  { id: "most", name: "Most jobs (offices, shops, schools, health care…)", rate: AVERAGE_WORKER, year: 2023, source: BLS_2023 },
  { id: "none", name: "Not working, retired or studying", rate: AVERAGE_WORKER, year: 2023, source: BLS_2023 },
  { id: "protective", name: "Police, firefighting or security", rate: 10.2, year: 2022, source: { label: "US Bureau of Labor Statistics, Census of Fatal Occupational Injuries 2022 (protective service)", url: "https://www.bls.gov/news.release/archives/cfoi_12192023.htm" } },
  { id: "construction", name: "Construction, mining or drilling", rate: 12.9, year: 2023, source: { label: "US Bureau of Labor Statistics, 2023 (construction and extraction), as reported by Construction Dive", url: "https://www.constructiondive.com/news/construction-deaths-2024-safety-bls/736002/" } },
  { id: "transport", name: "Driving, delivery or warehouse work", rate: 13.6, year: 2023, source: BLS_2023 },
  { id: "farmer", name: "Running a farm or ranch", rate: 19.0, year: 2023, source: BLS_HIGH },
  { id: "farming", name: "Farm work, fishing or forestry", rate: 24.4, year: 2023, source: BLS_2023 },
  { id: "refuse", name: "Collecting refuse or recycling", rate: 41.4, year: 2023, source: BLS_HIGH },
];
const jobOf = (h: HeroHealth) => JOBS.find((j) => j.id === h.job) ?? JOBS[0];

/** A job's extra accidental deaths a year per person (working ages, 18 to 70). */
export function jobExtra(h: HeroHealth, age: number): number {
  if (age < 18 || age >= 70 || h.job === "none") return 0;
  return Math.max(0, jobOf(h).rate - AVERAGE_WORKER) / 1e5;
}

/** The hero's state's rate of an outcome against the whole country's (1 for the country as a whole, a cause or cancer the
 * state data don't cover, or a state missing from them). */
export function placeRatio(b: Baseline, o: Outcome, h: HeroHealth): number {
  if (!h.place || !b.places) return 1;
  // Getting diabetes: how many there have it against the country (BRFSS, age-standardised), standing in for how many get it.
  if (o.kind === "onset") return b.places.people?.diabetes?.[h.place] ?? 1;
  if (o.kind === "death") return b.places.deaths[h.place]?.[o.base] ?? 1;
  return b.places.cancers[h.place]?.[o.base]?.[h.sex] ?? 1;
}

/** Where they live and what they do, as effects on an outcome (for showing what makes up its relative risk). */
export function contextEffects(b: Baseline, o: Outcome, h: HeroHealth, age: number, rate: number): Effect[] {
  const out: Effect[] = [];
  const share = placeShare(b, o, h, age);
  const x2 = (v: number) => `×${v.toFixed(2)}`;
  if (h.place && (Math.abs(Math.log(share.left)) > 0.005 || Math.abs(Math.log(share.observed)) > 0.005))
    out.push({
      factor: "Where they live",
      value:
        share.explained !== 1
          ? `${h.place}: its rate is ${x2(share.observed)} the country's; its people's habits alone would make it ${x2(share.explained)}, so ${x2(share.left)} is put down to the place itself (${share.left === 1 ? "habits explain all of it" : share.left === share.observed ? "habits explain none of it" : "the rest"}), as your hero's own habits are already counted`
          : `${h.place}, against the whole country (partly from how people there live, so it overlaps their own habits)`,
      rr: share.left,
      source:
        o.kind === "onset"
          ? { label: "CDC BRFSS 2019, adults told they have diabetes, age-standardised", url: "https://data.cdc.gov/d/dttw-5yxu" }
          : { label: b.places?.source ?? "NCHS and U.S. Cancer Statistics", url: o.kind === "death" ? "https://data.cdc.gov/d/bi63-dtpu" : "https://www.cdc.gov/united-states-cancer-statistics/" },
    });
  const extra = o.id === "accidents" || o.id === "all" ? jobExtra(h, age) : 0;
  if (extra > 0 && rate > extra) {
    const job = jobOf(h);
    out.push({ factor: "Job", value: `${job.name}: ${job.rate} work deaths a year per 100,000 workers (${job.year}), against ${AVERAGE_WORKER} for all workers`, rr: rate / (rate - extra), source: job.source });
  }
  return out;
}

/** Factors whose studies measured heart disease and stroke, not deaths from every cause: their effect on dying of any cause
 * is the heart disease and stroke deaths they add (or take away). (Sugary drinks count through getting diabetes.) */
const THROUGH = new Set(["Blood pressure", "Cholesterol", "Family", "Processed meat"]);

/** The hero's yearly death rate from any cause: the all-cause relative risks (smoking, weight, diabetes or the chance of it
 * by then, exercise, alcohol, fruit and vegetables, whole grains, nuts, drugs, air), plus the heart disease and stroke
 * deaths their blood pressure (and so their salt), cholesterol, family history and processed meat add; and those as effects. */
export function allCause(b: Baseline, h: HeroHealth, age: number): { rate: number; rr: number; through: Effect[] } {
  const all = OUTCOMES.find((o) => o.id === "all")!;
  const base = baseRate(b, all, h.sex, age);
  const state = diabetesState(b, h, age);
  const rate = base * effects(all, h, age, state).reduce((x, e) => x * e.rr, 1) * placeShare(b, all, h, age).left;
  const extra = new Map<string, { add: number; value: string; source: Source; via: string[] }>();
  for (const id of ["ihd", "stroke"]) {
    const o = OUTCOMES.find((x) => x.id === id)!;
    const own = baseRate(b, o, h.sex, age);
    const fx = effects(o, h, age, state);
    const total = fx.reduce((x, e) => x * e.rr, 1);
    const via = o.id === "ihd" ? "heart disease" : "stroke";
    for (const e of fx) {
      if (!THROUGH.has(e.factor)) continue;
      const had = extra.get(e.factor);
      const add = own * total * (1 - 1 / e.rr);
      extra.set(e.factor, { add: (had?.add ?? 0) + add, value: e.value, source: e.source, via: [...(had?.via ?? []), via] });
    }
    // Weight: dying of any cause (GBMC 2016) counts all of weight's heart disease and stroke deaths, those through blood
    // pressure among them; the hero's own blood pressure is counted on its own (above), so weight's part through blood
    // pressure is taken off: the deaths its total hazard ratio adds beyond its blood-pressure-adjusted one (Lu 2014).
    const wTot = weightCentred(o.id, h, age, "total");
    const wBp = weightCentred(o.id, h, age, "bp");
    const had = extra.get("Weight, through blood pressure");
    const add = -own * total * (wTot / wBp - 1);
    extra.set("Weight, through blood pressure", { add: (had?.add ?? 0) + add, value: `BMI ${fmt(bmiOf(h))}: its part through blood pressure, counted with blood pressure instead`, source: S.lu14, via: [...(had?.via ?? []), via] });
  }
  const added = [...extra.values()].reduce((x, v) => x + v.add, 0);
  // Kept above 0 (a rate can't be less); it doesn't bind for any hero in the tests' sweep.
  const final = Math.max(0, rate + added) + jobExtra(h, age);
  const through = [...extra].map(([factor, v]) => ({ factor, value: `${v.value} (through ${v.via.join(" and ")})`, rr: final / Math.max(1e-12, final - v.add), source: v.source }));
  return { rate: final, rr: base > 0 ? final / base : 1, through: through.filter((e) => Math.abs(Math.log(e.rr)) > 0.005) };
}

export interface Risk {
  outcome: Outcome;
  /** The chance this year, the next ten years, and over the rest of their life (to 100), for the hero and for the average person of the same age and sex. */
  year: number;
  tenYears: number;
  lifetime: number;
  avgYear: number;
  avgTenYears: number;
  avgLifetime: number;
  /** How many times the average person's yearly rate (the relative risk), and the odds ratio this year. */
  rr: number;
  oddsRatio: number;
  effects: Effect[];
}

const prob = (rate: number) => 1 - Math.exp(-rate);
const END = 100;

/** The chance of an outcome over the next `years` years, allowing for dying of something else first: each year, the
 * chance of being alive (and, for a cancer, not yet having had it) times that year's chance of it. */
function cumulative(rateOf: (age: number) => number, deathOf: (age: number) => number, from: number, years: number, once: boolean): number {
  let alive = 1;
  let free = 1;
  let had = 0;
  for (let a = from; a < Math.min(END, from + years); a++) {
    const p = prob(rateOf(a + 0.5));
    had += alive * free * p;
    if (once) free *= 1 - p;
    alive *= 1 - prob(deathOf(a + 0.5));
  }
  return Math.min(1, had);
}

/** The hero's risks for every outcome that applies to them. */
export function risks(b: Baseline, h: HeroHealth): Risk[] {
  const all = OUTCOMES.find((o) => o.id === "all")!;
  const myDeath = (age: number) => heroRate(b, all, h, age).rate;
  const avgDeath = (age: number) => baseRate(b, all, h.sex, age);
  return OUTCOMES.filter((o) => (!o.sex || o.sex === h.sex) && !(o.kind === "onset" && h.diabetes)).map((o) => {
    const mine = (age: number) => heroRate(b, o, h, age).rate;
    const avg = (age: number) => baseRate(b, o, h.sex, age);
    const now = heroRate(b, o, h, h.age + 0.5);
    const year = prob(now.rate);
    const avgYear = prob(avg(h.age + 0.5));
    const odds = (p: number) => p / (1 - p);
    const cancer = o.kind !== "death";
    return {
      outcome: o,
      year,
      tenYears: o.id === "all" ? 1 - survival(myDeath, h.age, 10) : cumulative(mine, myDeath, h.age, 10, cancer),
      lifetime: o.id === "all" ? 1 : cumulative(mine, myDeath, h.age, END, cancer),
      avgYear,
      avgTenYears: o.id === "all" ? 1 - survival(avgDeath, h.age, 10) : cumulative(avg, avgDeath, h.age, 10, cancer),
      avgLifetime: o.id === "all" ? 1 : cumulative(avg, avgDeath, h.age, END, cancer),
      rr: now.rr,
      oddsRatio: avgYear > 0 && year < 1 ? odds(year) / odds(avgYear) : now.rr,
      effects: [...effects(o, h, h.age + 0.5), ...(o.id === "all" ? allCause(b, h, h.age + 0.5).through : []), ...contextEffects(b, o, h, h.age + 0.5, now.rate)],
    };
  });
}

function survival(death: (age: number) => number, from: number, years: number): number {
  let alive = 1;
  for (let a = from; a < Math.min(END + 10, from + years); a++) alive *= 1 - prob(death(a + 0.5));
  return alive;
}

/** Years of life left on average (to 110), for the hero and for the average person of the same age and sex. */
export function lifeExpectancy(b: Baseline, h: HeroHealth): { hero: number; average: number } {
  const all = OUTCOMES.find((o) => o.id === "all")!;
  const left = (death: (age: number) => number) => {
    let alive = 1;
    let years = 0;
    for (let a = h.age; a < 110; a++) {
      const q = prob(death(a + 0.5));
      years += alive * (1 - q / 2);
      alive *= 1 - q;
    }
    return years;
  };
  return { hero: left((a) => heroRate(b, all, h, a).rate), average: left((a) => baseRate(b, all, h.sex, a)) };
}

/** A made-up hero at random (within realistic ranges), for trying things out. */
export function randomHero(rand: () => number = Math.random): HeroHealth {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const sex: Sex = rand() < 0.5 ? "F" : "M";
  const heightCm = Math.round((sex === "F" ? 162 : 176) + (rand() - 0.5) * 20);
  const bmi = 19 + rand() * 18;
  return {
    age: Math.round(20 + rand() * 60),
    sex,
    heightCm,
    weightKg: Math.round(bmi * (heightCm / 100) ** 2),
    smoking: pick(["never", "never", "never", "former", "current"] as const),
    drinks: pick([0, 0, 2, 4, 7, 10, 14, 21, 30]),
    exercise: pick([0, 30, 60, 150, 150, 300, 450]),
    systolic: Math.round(105 + rand() * 50),
    cholesterol: Math.round(150 + rand() * 110),
    diabetes: rand() < 0.12,
    family: { heart: rand() < 0.15, breast: rand() < 0.1 ? 1 : 0, colorectal: rand() < 0.08, prostate: rand() < 0.08 ? 1 : 0 },
    genes: { brca1: rand() < 0.03, brca2: false },
    place: "",
    job: pick(["most", "most", "most", "none", "construction", "transport", "farming", "protective"]),
    fruitVeg: pick([1, 2, 3, 4, 5, 5, 6, 8, 10]),
    wholeGrains: pick([0, 0, 1, 1, 2, 3, 4]),
    processedMeat: pick([0, 1, 2, 3, 5, 7, 10, 14]),
    redMeat: pick([0, 1, 3, 5, 7, 10]),
    nuts: pick([0, 0, 1, 2, 3, 5, 7]),
    sugaryDrinks: pick([0, 0, 0, 0.5, 1, 2, 3]),
    sodium: Math.round(15 + rand() * 40) / 10,
    drugs: rand() < 0.06 ? pick(DRUGS).id : "none",
    pm25: Math.round(40 + rand() * 80) / 10,
  };
}

/** A saved profile, checked (anything missing or out of range set to the average's). */
export function cleanHero(x: unknown): HeroHealth {
  const a = AVERAGE_HERO;
  const o = (x && typeof x === "object" ? x : {}) as Partial<HeroHealth>;
  const n = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
  const f = (o.family ?? {}) as Partial<HeroHealth["family"]>;
  const g = (o.genes ?? {}) as Partial<HeroHealth["genes"]>;
  return {
    age: Math.round(n(o.age, 18, 99, a.age)),
    sex: o.sex === "M" ? "M" : "F",
    heightCm: n(o.heightCm, 120, 220, a.heightCm),
    weightKg: n(o.weightKg, 30, 250, a.weightKg),
    smoking: o.smoking === "current" || o.smoking === "former" ? o.smoking : "never",
    drinks: n(o.drinks, 0, 100, a.drinks),
    exercise: n(o.exercise, 0, 2000, a.exercise),
    systolic: n(o.systolic, 80, 220, a.systolic),
    cholesterol: n(o.cholesterol, 100, 400, a.cholesterol),
    diabetes: o.diabetes === true,
    family: { heart: f.heart === true, breast: Math.round(n(f.breast, 0, 3, 0)), colorectal: f.colorectal === true, prostate: Math.round(n(f.prostate, 0, 2, 0)) },
    genes: { brca1: g.brca1 === true, brca2: g.brca2 === true && g.brca1 !== true },
    place: typeof o.place === "string" ? o.place.slice(0, 60) : "",
    job: JOBS.some((j) => j.id === o.job) ? (o.job as string) : "most",
    fruitVeg: n(o.fruitVeg, 0, 30, a.fruitVeg),
    wholeGrains: n(o.wholeGrains, 0, 20, a.wholeGrains),
    processedMeat: n(o.processedMeat, 0, 50, a.processedMeat),
    redMeat: n(o.redMeat, 0, 50, a.redMeat),
    nuts: n(o.nuts, 0, 50, a.nuts),
    sugaryDrinks: n(o.sugaryDrinks, 0, 20, a.sugaryDrinks),
    sodium: n(o.sodium, 0.5, 10, a.sodium),
    drugs: DRUGS.some((d) => d.id === o.drugs) ? (o.drugs as string) : "none",
    pm25: n(o.pm25, 0, 60, a.pm25),
  };
}

/**
 * Food and disease: the evidence behind the Health tab's nutrition section.
 *
 * Three data files, each fetched when it's needed:
 * - evidence.json: 262 results from 115 papers, read by hand and checked word for word against the papers
 *   (scripts/nutrition/check.py), with who was studied, how, and what could bias it; 13 dose curves; trials against cohorts;
 *   and trials of whole diets.
 * - foods/<id>.json: every review, cohort study, trial and genetic study PubMed finds for a food, its results read by a
 *   program (scripts/nutrition/dive.py), so shown apart from the checked ones and labelled.
 * - nhanes.json: what US adults who eat a food are like, and how well a day's recall measures it (scripts/nutrition/surveys.py).
 *
 * Studies from China are left out (scripts/nutrition/china.py): those whose first author works there, or whose people all live
 * there. Reviews and trials that only include some Chinese studies or people stay, since their numbers can't be split.
 *
 * Reported numbers are strings, shown exactly as printed. Anything worked out here (E-values, bias, how error weakens a
 * result) is marked as worked out where it's shown. docs/health-methods-log.md has the assumptions.
 */
import { loadPacked } from "@/lib/packed";

export type Design = "cohorts" | "trial" | "trials" | "genetic";

export interface Row {
  exp: string;
  out: string;
  /** RR, HR, OR, or MD (a difference in means, in `unit`). */
  m: string;
  v: string;
  lo: string;
  hi: string;
  per: string;
  design: Design;
  pmid: string;
  quote: string;
  author: string;
  year: string;
  journal: string;
  title: string;
  /** The certainty of evidence, and the system that rates it so. */
  cert?: string;
  certby?: string;
  i2?: string;
  note?: string;
  /** A trial's or review's own name. */
  name?: string;
  /** The interval's level when it isn't 95%. */
  level?: string;
  /** Another review of a question that already has a lead one. */
  alternate?: boolean;
  biomarker?: boolean;
  /** [replaced food, replacement] */
  swap?: [string, string];
  unit?: string;
  signed?: boolean;
  /** The PubMed Central id, when the words are in the full text and not the abstract. */
  fulltext?: string;
}

export interface Study {
  type: string;
  pop: string;
  size: string;
  diet?: string;
  how: string;
  /** Limits the authors give. */
  said?: string[];
  /** Ways this kind of study can go wrong (codes in PRONE): our judgement, from its design. */
  prone: string[];
  fund?: string;
  /** Whether the full text was open to read; otherwise only the abstract was. */
  full: boolean;
}

export interface Curve {
  exp: string;
  name: string;
  out: string;
  m: string;
  unit: string;
  time: string;
  /** The amount every other amount is compared with. */
  ref: number;
  /** [amount, estimate, low, high]; the reference has no interval. */
  p: [number, string, string, string][];
  pmid: string;
  author: string;
  year: string;
  journal: string;
  where: string;
  quote?: string;
  note?: string;
}

export interface Evidence {
  searched: string;
  rows: Row[];
  studies: Record<string, Study>;
  curves: Curve[];
  trialsVsCohorts: { source: string; rows: { m: string; v: string; lo: string; hi: string; pi: [number, number]; label: string; sub: string }[] };
  dietTrialsNetwork: { source: string; diets: { name: string; r: [string, number, string][] }[] };
}

/** [outcome, contrast, measure, estimate, low, high, the abstract's words] */
export type Effect = [string, "per" | "hl" | "cat" | "rev", string, string, string, string, string];
export type Review = [number, string, number, string, string, Effect[], string];
export type Cohort = [number, string, number, string, string, number | null, number | null, Effect[], string];
/** [outcome, whether the trial's diet had more or less of the food, measure, estimate, low, high, what was compared, 1 if the
 * people already had the disease]: picked and checked by hand (scripts/nutrition/trial_results.py). */
export type TrialResult = [string, "more" | "less", string, string, string, string, string, 1?];
export type Trial = [number, string, number, string, string, number | null, number | null, string[], string, TrialResult[]?];
export type Gene = [number, string, number, string, string];
export interface FoodFile {
  id: string;
  reviews: Review[];
  cohorts: Cohort[];
  trials: Trial[];
  genes: Gene[];
  left: { china: number; retracted: number; other: number; short: number };
  /** Major trials the searches missed, added by hand. */
  added: number;
}

export type Band = [number, number, number];
export interface Nhanes {
  n: number;
  source: string;
  traits: Record<string, string>;
  groups: Record<string, { label: string; ate: Band; n: [number, number]; who: Record<string, [Band, Band]>; with: Record<string, [number, number]> }>;
  days: Record<string, { label: string; icc: number; food?: boolean; zero?: number }>;
}

function once<T>(url: string): () => Promise<T | null> {
  let promise: Promise<T | null> | null = null;
  return () => {
    promise ??= loadPacked<T>(url)
      .catch(() => null)
      .then((d) => {
        // A failed download can be tried again.
        if (!d) promise = null;
        return d;
      });
    return promise;
  };
}
export const loadEvidence = once<Evidence>("/health/nutrition/evidence.json");
export const loadNhanes = once<Nhanes>("/health/nutrition/nhanes.json");
export const loadFoodIndex = once<Record<string, [number, number, number, number, number]>>("/health/nutrition/foods/index.json");
const foodLoaders = new Map<string, () => Promise<FoodFile | null>>();
export function loadFood(id: string): Promise<FoodFile | null> {
  let load = foodLoaders.get(id);
  if (!load) foodLoaders.set(id, (load = once<FoodFile>(`/health/nutrition/foods/${id}.json`)));
  return load();
}

// --- Names -----------------------------------------------------------------------------------------------------------

/** Every food, nutrient and diet in evidence.json. */
export const EXPOSURES: Record<string, string> = {
  wholegrain: "Whole grains",
  refined: "Refined grains",
  whiterice: "White rice",
  veg: "Vegetables",
  fruit: "Fruit",
  potato: "Potatoes",
  potatofried: "Fried potatoes",
  nuts: "Nuts",
  legumes: "Beans and lentils",
  soy: "Soy",
  eggs: "Eggs",
  dairy: "Dairy",
  cheese: "Cheese",
  dairyfood: "Dairy food",
  butter: "Butter",
  oliveoil: "Olive oil",
  fish: "Fish",
  poultry: "Poultry",
  redmeat: "Red meat",
  procmeat: "Processed meat",
  ssb: "Sugary drinks",
  asb: "Diet drinks",
  coffee: "Coffee",
  decaf: "Decaf coffee",
  tea: "Tea",
  alcohol: "Alcohol",
  chocolate: "Chocolate",
  cocoa: "Cocoa extract",
  upf: "Ultra-processed food",
  fibre: "Fibre",
  satfat: "Saturated fat",
  transfat: "Trans fat",
  linoleic: "Linoleic acid (seed oils)",
  lowfat: "Low-fat diet",
  sodium: "Sodium",
  potassium: "Potassium",
  salt: "Salt substitute",
  omega3: "Fish oil",
  vitd: "Vitamin D",
  vitc: "Vitamin C",
  vite: "Vitamin E",
  betacarotene: "Beta-carotene",
  multivit: "Multivitamin",
  med: "Mediterranean",
  hei: "Healthy eating scores",
  dash: "DASH",
  mind: "MIND",
  nordic: "Nordic",
  eatlancet: "EAT-Lancet",
  plant: "Plant-based",
  plantgood: "Healthy plant-based",
  veggie: "Vegetarian",
  vegan: "Vegan",
  lowcarb: "Low-carbohydrate",
  lowcarbanimal: "Carbs swapped for animal food",
  lowcarbplant: "Carbs swapped for plant food",
  lowgi: "High glycaemic index",
  fasting: "Fasting",
  weight: "Losing weight",
};

export const OUTCOMES: Record<string, string> = {
  death: "Death, any cause",
  cvd: "Cardiovascular disease",
  chd: "Heart disease",
  mi: "Heart attack",
  stroke: "Stroke",
  isch: "Ischaemic stroke",
  ich: "Bleeding stroke",
  hf: "Heart failure",
  af: "Atrial fibrillation",
  t2d: "Type 2 diabetes",
  htn: "High blood pressure",
  cancer: "Any cancer",
  crc: "Colorectal cancer",
  breast: "Breast cancer",
  prostate: "Prostate cancer",
  lung: "Lung cancer",
  stomach: "Stomach cancer",
  liver: "Liver disease or cancer",
  pancreas: "Pancreatic cancer or disease",
  othercancer: "Another cancer",
  adenoma: "Bowel polyps returning",
  dementia: "Dementia",
  cognition: "Memory and thinking",
  fracture: "Fractures",
  bone: "Fractures and bone loss",
  obese: "Overweight or obesity",
  mets: "Metabolic syndrome",
  kidney: "Kidney disease",
  depression: "Depression",
  gout: "Gout",
  resp: "Lung disease",
  cause: "Dying of one named cause",
  ldl: "LDL cholesterol",
  sbp: "Blood pressure (top number)",
  weight: "Weight",
};

export const DESIGNS: Record<Design, { icon: string; label: string }> = {
  cohorts: { icon: "🔭", label: "Cohorts" },
  genetic: { icon: "🧬", label: "Genes" },
  trials: { icon: "🧪", label: "Trials, pooled" },
  trial: { icon: "🧪", label: "Trial" },
};

/** A name inside a sentence: "vitamin C", but "Mediterranean" and "DASH" as they are. */
export const lower = (name: string) => (/^(Mediterranean|MIND|DASH|Nordic|EAT-Lancet|LDL)/.test(name) ? name : name[0].toLowerCase() + name.slice(1));

/** What a trial measured, for the lists. */
export const TRIAL_KINDS: Record<string, string> = {
  disease: "disease",
  bp: "blood pressure",
  lipids: "cholesterol and fats",
  glucose: "blood sugar",
  weight: "weight",
  vessel: "blood vessels",
  inflam: "inflammation",
  gut: "gut",
  brain: "brain and mood",
};

export const CONTRASTS: Record<Effect[1], string> = {
  per: "per amount",
  hl: "highest against lowest",
  cat: "one group against another",
  rev: "low against high",
};

/** The foods and diets with a page each. `reading`: what it adds up to, in our words. */
export interface Food {
  id: string;
  label: string;
  emoji: string;
  group: "Plants" | "Animal foods" | "Drinks" | "Fats, salt and fibre" | "Whole diets";
  exps: string[];
  /** Its group in nhanes.json, if it has one. */
  eaters?: string;
  reading: string;
}
export const FOODS: Food[] = [
  { id: "wholegrain", label: "Whole grains", emoji: "🌾", group: "Plants", exps: ["wholegrain"], eaters: "wholegrain", reading: "Lower risk of nearly everything looked at, by 5 to 13% a serving; stroke isn't clear. Trials show a little less LDL cholesterol; none was long enough to count heart attacks. People who eat them smoke less and more often have a degree, so some of this may be the people and not the grain." },
  { id: "refined", label: "Refined grains and white rice", emoji: "🍚", group: "Plants", exps: ["refined", "whiterice"], reading: "Refined grains as a group show next to nothing. White rice shows no clear link with diabetes in Western countries, where people eat little of it. The same review found one in Asia, where people eat far more, but that number rests partly on studies from China, so it's left out." },
  { id: "veg", label: "Vegetables", emoji: "🥦", group: "Plants", exps: ["veg"], eaters: "veg", reading: "Small and steady: up to 8% lower risk a serving, and nothing for high blood pressure. In one very large British study most of the link with heart disease went once people's habits were allowed for." },
  { id: "fruit", label: "Fruit", emoji: "🍎", group: "Plants", exps: ["fruit"], eaters: "fruit", reading: "Lower risk by 2 to 10% a serving. For diabetes the curve stops falling after about three servings a day. Fruit eaters smoke less than half as often as other people, which any study has to undo." },
  { id: "potato", label: "Potatoes", emoji: "🥔", group: "Plants", exps: ["potato", "potatofried"], eaters: "fries", reading: "It depends on the cooking. Fries go with more diabetes and high blood pressure; potatoes as a whole show little for heart disease, stroke or death. A study that only asks about “potatoes” mixes the two up." },
  { id: "nuts", label: "Nuts", emoji: "🥜", group: "Plants", exps: ["nuts"], eaters: "nuts", reading: "The largest links of any food here, which is a reason for care: nut eaters smoke half as often and far more of them have a degree. Trials do show lower LDL cholesterol, and a trial of a Mediterranean diet with nuts had fewer heart attacks and strokes." },
  { id: "legumes", label: "Beans and lentils", emoji: "🫘", group: "Plants", exps: ["legumes"], reading: "A little less heart disease and slightly fewer deaths, and nothing clear for stroke or diabetes. In trials they lower LDL cholesterol." },
  { id: "soy", label: "Soy", emoji: "🫛", group: "Plants", exps: ["soy"], reading: "Reviews disagree: one finds fewer deaths from heart disease, another finds nothing clear. Soy protein lowers LDL cholesterol a little in trials lasting weeks." },
  { id: "chocolate", label: "Chocolate and cocoa", emoji: "🍫", group: "Plants", exps: ["chocolate", "cocoa"], reading: "Slightly less heart disease in cohorts. A large trial of cocoa extract found a lower number that could still be chance." },
  { id: "eggs", label: "Eggs", emoji: "🥚", group: "Animal foods", exps: ["eggs"], reading: "No clear link with heart disease, stroke or death at about one a day. For diabetes, American studies find more and European ones find nothing, perhaps because Americans eat eggs with bacon and sausages. Trials show more eggs raise LDL cholesterol." },
  { id: "dairy", label: "Milk, yoghurt and cheese", emoji: "🥛", group: "Animal foods", exps: ["dairy", "cheese", "dairyfood"], reading: "Slightly less bowel cancer, high blood pressure and stroke, and no link with death. The small link with less diabetes comes from Asian and Australian studies only. “Dairy” adds up milk, cheese and yoghurt, which may not act alike. In a trial in care homes, more dairy food meant fewer fractures." },
  { id: "fish", label: "Fish", emoji: "🐟", group: "Animal foods", exps: ["fish"], eaters: "fish", reading: "Less heart disease and stroke in cohorts. Trials of fish oil show perhaps a little less heart disease and nothing clear for the rest, so it may not be the oil, or fish eaters may differ in other ways. Few people eat fish on any one day, so a day's recall says little about who eats it." },
  { id: "poultry", label: "Chicken and other poultry", emoji: "🍗", group: "Animal foods", exps: ["poultry"], reading: "Close to nothing either way: slightly fewer deaths, a little more diabetes. For bowel cancer, British cohorts found less and a larger review found no link. It mostly matters for what it replaces." },
  { id: "redmeat", label: "Red meat", emoji: "🥩", group: "Animal foods", exps: ["redmeat"], eaters: "redmeat", reading: "Higher risk of everything looked at, by 10 to 23%, but how sure this is remains disputed: one system rates the diabetes link “high” and another gives it two stars of five. Trials show it raises LDL cholesterol against beans and nuts, not against fish." },
  { id: "procmeat", label: "Processed meat", emoji: "🥓", group: "Animal foods", exps: ["procmeat"], eaters: "procmeat", reading: "The most consistent food for harm: 12 to 27% higher risk a serving. For diabetes we use the newest and largest analysis, which found less than half the earlier excess (15% against 37%). None of the trials we found counted disease." },
  { id: "butter", label: "Butter and seed oils", emoji: "🧈", group: "Fats, salt and fibre", exps: ["butter", "linoleic"], reading: "Butter on its own shows almost nothing in pooled cohorts, yet it raises LDL cholesterol against olive oil in a trial, and swapping it for olive oil goes with slightly less heart disease. A good example of “compared with what?”." },
  { id: "oliveoil", label: "Olive oil", emoji: "🫒", group: "Fats, salt and fibre", exps: ["oliveoil"], reading: "Lower risk of dying, heart disease and diabetes in cohorts, and it was one arm of the best-known diet trial. That trial tested a whole diet with olive oil given free, not the oil alone." },
  { id: "satfat", label: "Saturated and other fats", emoji: "🍔", group: "Fats, salt and fibre", exps: ["satfat", "transfat", "linoleic", "lowfat"], reading: "Trans fat is the clear one. For saturated fat, cohorts show no clear link with heart disease, while pooled trials of cutting it found fewer cardiovascular events but no clear fall in deaths. Cutting all fat didn't prevent heart disease in the largest trial." },
  { id: "salt", label: "Salt and potassium", emoji: "🧂", group: "Fats, salt and fibre", exps: ["sodium", "potassium", "salt"], reading: "The best proven of all. Trials show blood pressure falls in step with salt, and in one long follow-up people taught to eat less of it had less cardiovascular disease. Salt can be measured in urine, so there's less guessing." },
  { id: "fibre", label: "Fibre", emoji: "🥣", group: "Fats, salt and fibre", exps: ["fibre"], reading: "About a tenth lower risk of death, bowel cancer and diabetes per 10 g. But a four-year trial of a high-fibre, low-fat diet didn't stop bowel polyps coming back. A fibre supplement does lower LDL cholesterol." },
  { id: "omega3", label: "Fish oil and omega-3", emoji: "💊", group: "Fats, salt and fibre", exps: ["omega3"], reading: "Tested in many large trials, unlike most foods: little or no effect on cardiovascular events, and perhaps slightly less heart disease." },
  { id: "ssb", label: "Sugary drinks", emoji: "🥤", group: "Drinks", exps: ["ssb"], eaters: "ssb", reading: "More diabetes and heart disease in cohorts, and trials show weight falls when diet drinks replace them. People drink much the same from one day to the next, so it's measured better than most foods." },
  { id: "asb", label: "Diet drinks and sweeteners", emoji: "🥫", group: "Drinks", exps: ["asb"], eaters: "asb", reading: "Cohorts and trials point opposite ways. In cohorts, people who drink them get more diabetes; in trials, they lose a little weight. People often switch to diet drinks because of their weight, so the drink may follow the risk." },
  { id: "coffee", label: "Coffee", emoji: "☕", group: "Drinks", exps: ["coffee", "decaf"], eaters: "coffee", reading: "Lower risk of death and diabetes, and decaf looks much the same, so it isn't the caffeine. People born to drink more coffee don't get less diabetes, which suggests part of the link is something else about coffee drinkers." },
  { id: "tea", label: "Tea", emoji: "🍵", group: "Drinks", exps: ["tea"], reading: "About a tenth fewer deaths in the heaviest tea drinkers, with no more gained past about two cups a day. It's clearest in Asian studies and not seen in European ones. In small, short trials black tea lowers blood pressure a little; that review was paid for by a tea company." },
  { id: "alcohol", label: "Alcohol", emoji: "🍷", group: "Drinks", exps: ["alcohol"], reading: "Drinkers have more strokes and breast cancer. They seem to have fewer heart attacks, but people whose genes make them drink less don't have more. Counting people who quit because they were ill as “non-drinkers” flatters drinking." },
  { id: "upf", label: "Ultra-processed food", emoji: "🍟", group: "Whole diets", exps: ["upf"], reading: "More of nearly everything in cohorts, rated low or very low certainty because the group holds very different foods. In a two-week trial people ate about 500 kcal more a day on it, and in an eight-week trial they lost less weight." },
  { id: "med", label: "Mediterranean diet", emoji: "🥗", group: "Whole diets", exps: ["med"], reading: "The best tested diet: cohorts and trials agree on less cardiovascular disease, though the main trial found no clear difference in deaths. (A pooling of trials, some with exercise or drugs added, did.) The main trial had faults in how people were assigned and was published again in 2018 with much the same result." },
  { id: "dash", label: "DASH and other healthy diets", emoji: "🍽️", group: "Whole diets", exps: ["dash", "hei", "mind", "eatlancet", "nordic"], reading: "The closest followers have about a fifth less disease on almost any healthy-diet score, whichever foods it counts, which hints at the people as well as the food. DASH lowers blood pressure in trials; the MIND diet's trial found no benefit for memory." },
  { id: "plant", label: "Plant-based and vegetarian", emoji: "🌱", group: "Whole diets", exps: ["plant", "plantgood", "veggie", "vegan"], reading: "Less heart disease and diabetes, more so when the plant foods are the healthy ones. Vegans had more bowel cancer in one pooled study, from few vegans and many tests." },
  { id: "lowcarb", label: "Low-carbohydrate diets", emoji: "🍳", group: "Whole diets", exps: ["lowcarb", "lowcarbanimal", "lowcarbplant"], reading: "It depends on what replaces the carbohydrate: animal foods go with more deaths, plant foods with fewer. For weight, a year-long trial found healthy low-carb and low-fat diets did equally well." },
  { id: "lowgi", label: "Glycaemic index", emoji: "🍞", group: "Whole diets", exps: ["lowgi"], reading: "Diets with the highest glycaemic index go with more diabetes and heart disease. It's hard to measure: the index comes from tables, not from the food people ate." },
  { id: "fasting", label: "Intermittent fasting", emoji: "⏰", group: "Whole diets", exps: ["fasting"], reading: "Weight falls about as much as with ordinary diet advice. There are hardly any long studies, so nothing is known about disease." },
];
export const foodOf = (exp: string): Food | undefined => FOODS.find((f) => f.exps.includes(exp));

/** How each kind of study can go wrong: [name, what it means]. */
export const PRONE: Record<string, [string, string]> = {
  confound: ["Confounding", "People who eat it differ in other ways (smoking, exercise, money), and adjusting never removes all of that."],
  measure: ["Measuring diet", "Diet is self-reported. Mistakes usually make a real link look weaker, but can also bend it."],
  between: ["Studies disagree", "The pooled studies differ more than chance would explain, so the average hides real differences."],
  pubbias: ["Missing studies", "Studies that find nothing are less likely to be published."],
  hl: ["Highest against lowest", "The top and bottom groups eat different amounts in each study, so the number has no fixed dose."],
  pattern: ["A diet score", "It adds up many foods, so it can't say which one matters."],
  open: ["Not blinded", "People knew which diet they were on, which can change what else they do."],
  adhere: ["Drifting off the diet", "People stop following it, which shrinks the difference between the groups."],
  package: ["Several changes at once", "The diet changed more than one thing, so the effect isn't one food's."],
  short: ["Too short", "Weeks or months, while disease takes years."],
  marker: ["A marker, not disease", "It measured something in the blood or on the scales, which doesn't always follow through to disease."],
  volunteer: ["Volunteers", "People who join studies are healthier than the rest."],
  occup: ["One kind of people", "Nurses, doctors and the like: similar education and habits, not the whole country."],
  reverse: ["Reverse causation", "Early illness or risk can change what people eat, so the diet follows the disease."],
  pill: ["A pill, not a food", "A supplement's effect may not be the food's, or the other way round."],
  fewstud: ["Few studies", "Too few to be sure, or to see why they differ."],
  fewevents: ["Few events", "Few people fell ill, so the number could easily be chance."],
  swap: ["Compared with what?", "It depends on what the food replaced, which isn't always known."],
  special: ["A special group", "Patients or people in institutions, so it may not hold for everyone."],
  lumped: ["Different foods as one", "The group holds foods that may act differently."],
  recall: ["Asked after falling ill", "Some studies asked people about past diet once they were ill, which colours what they remember."],
  select: ["Self-chosen groups", "People choose to be vegetarian, and those who do differ in many other ways."],
  geneprox: ["Genes that do other things", "The gene may affect health by another route than the food."],
  genesmall: ["Weak genes", "The gene changes intake only slightly, so a real effect could be missed."],
  multi: ["Many tests", "With many foods and diseases tested, some links appear by chance."],
  missing: ["Missing records", "Some people's results or records are missing."],
  overlap: ["Shared studies", "The reviews it sums up use many of the same studies."],
  earlystop: ["Stopped early", "Trials stopped early tend to overstate the effect."],
  cluster: ["Groups, not people", "Whole villages or homes were assigned, so there are fewer independent comparisons than people."],
  modelswap: ["A swap on paper", "The swap is worked out from a model; no one was watched making it."],
  shortexp: ["Little time on the diet", "Most people followed it for under a year."],
  randfault: ["Faults in assigning people", "Some people weren't assigned at random."],
  fixed: ["Assumes one true effect", "Its method assumes every study measures the same effect, which makes the interval too narrow."],
  crossover: ["One diet after the other", "The first diet's effects may carry over into the second."],
};

// --- Reading a result ---------------------------------------------------------------------------------------------------

export const num = (s: string) => Number(s);
export const rowKey = (r: Row) => `${r.exp}|${r.out}|${r.pmid}|${r.per}|${r.v}`;
export const rowName = (r: Row) => (r.swap ? `${EXPOSURES[r.swap[0]]} → ${lower(EXPOSURES[r.swap[1]])}` : EXPOSURES[r.exp]);
/** Which side of no difference the whole interval is on: lower risk, higher risk, or neither. */
export const side = (r: { lo: string; hi: string; m?: string }): "lower" | "higher" | "unclear" => {
  const none = r.m === "MD" ? 0 : 1;
  return num(r.hi) < none ? "lower" : num(r.lo) > none ? "higher" : "unclear";
};
export const intervalName = (r: Row) => r.level ?? (r.certby === "Burden of Proof" ? "95% UI" : "95% CI");
/** A result as it's printed: "RR 0.92 (95% CI 0.89 to 0.95)". */
export const resultText = (r: Row) => (r.m === "MD" ? `${r.v} ${r.unit ?? ""} (${intervalName(r)} ${r.lo} to ${r.hi})` : `${r.m} ${r.v} (${intervalName(r)} ${r.lo} to ${r.hi})`);
export const isHighLow = (r: Row) => /highest|closest|vs non-|drinkers vs/.test(r.per);
/** One amount against none or little ("three cups a day vs none"), so neither per amount nor highest against lowest. */
export const isVersus = (r: Row) => !isHighLow(r) && /\bvs\b/.test(r.per);
export const pubmed = (pmid: string | number) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
/** How many of four dots a rating fills (0 for none given). Stars are another scale, shown in words. */
export const certaintyDots = (cert?: string): number => (!cert || /star|not rated/.test(cert) ? 0 : /^high/.test(cert) ? 4 : /^moderate/.test(cert) ? 3 : /^(low|mostly low)/.test(cert) ? 2 : 1);

/** The lead result for a food and an outcome: a pooled cohort one, not another review of it. */
export function lead(rows: readonly Row[], exp: string, out: string): Row | undefined {
  const of = (o: string) => rows.find((r) => r.exp === exp && r.out === o && r.design === "cohorts" && !r.alternate && !r.biomarker && !r.swap && r.m !== "MD");
  // Alcohol's heart disease review counted heart attacks.
  return of(out) ?? (out === "chd" ? of("mi") : undefined);
}

// --- Worked out here -------------------------------------------------------------------------------------------------------

/** VanderWeele and Ding 2017's E-value: how strongly something left out would have to be linked with both the food and the
 * disease (as a risk ratio) to explain a risk ratio away on its own. */
export function eValue(rr: number): number {
  const r = rr < 1 ? 1 / rr : rr;
  return r + Math.sqrt(r * (r - 1));
}
/** The E-value for the end of the interval nearer no difference (1 if the interval includes it). */
export function eValueLimit(lo: number, hi: number): number {
  return lo > 1 ? eValue(lo) : hi < 1 ? eValue(hi) : 1;
}

/** The false risk ratio a habit makes when the food does nothing: `eaters` and `others` are the shares with the habit, `rr`
 * the habit's own risk ratio (Bross 1966's formula). */
export function confounded(eaters: number, others: number, rr: number): number {
  return (eaters * (rr - 1) + 1) / (others * (rr - 1) + 1);
}
/** What's left of it when adjusting removes a share of it (on the log scale). */
export const leftOver = (bias: number, removed: number) => Math.exp(Math.log(bias) * (1 - removed));

/** The share of a true link (on the log scale) that's left when intake is the mean of `days` recalled days whose
 * day-to-day reliability is `icc` (classical error). */
export const attenuation = (icc: number, days = 1) => (days * icc) / (1 + (days - 1) * icc);
/** The risk ratio a study would see. */
export const seen = (trueRr: number, factor: number) => Math.exp(Math.log(trueRr) * factor);
/** Days of recall needed for the mean to correlate `r` with what someone usually eats (Black 1983's formula). */
export const daysNeeded = (icc: number, r: number) => ((r * r) / (1 - r * r)) * ((1 - icc) / icc);

/** A repeatable stream of random numbers, so a simulated picture is the same each time. */
function stream(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Shape = "straight" | "threshold" | "jcurve";
/** Made-up true curves for the simulation: the risk at an amount from 0 to 10 servings (1: the usual risk). */
export const trueRisk: Record<Shape, (x: number) => number> = {
  straight: (x) => 1 + 0.08 * x,
  threshold: (x) => (x < 5 ? 1 : 1 + 0.2 * (x - 5)),
  jcurve: (x) => 1.3 - 0.2 * x + 0.0333 * x * x,
};
/** Simulated: 20,000 people with a true usual amount (5 servings on average, spread 2), who say what they eat with error. They're
 * put into ten equal groups by what they say, and each group's risk is compared with the lowest group's. `icc`: how much of the
 * spread in what people say is real (1: no error, the groups anyone would want). */
export function seenByTenths(shape: Shape, icc: number, people = 20000): number[] {
  const rand = stream(7);
  const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const spread = 2;
  const error = spread * Math.sqrt((1 - icc) / icc);
  const list = Array.from({ length: people }, () => {
    const usual = Math.min(10, Math.max(0, 5 + spread * normal()));
    return { said: usual + error * normal(), risk: trueRisk[shape](usual) };
  }).sort((a, b) => a.said - b.said);
  const size = people / 10;
  const tenths = Array.from({ length: 10 }, (_, g) => list.slice(g * size, (g + 1) * size).reduce((s, p) => s + p.risk, 0) / size);
  return tenths.map((t) => t / tenths[0]);
}

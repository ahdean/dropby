/**
 * Standard of care: what the main (mostly US) clinical guideline for each condition recommends, for most adults, as a first
 * choice of drug, and which other drugs it recommends; so the trials' treatments can be marked. Written here from each
 * guideline (linked), for learning: guidelines change, and a person's own treatment depends on them, which only their
 * clinician can weigh. Cancers aren't listed drug by drug (their treatment turns on the cancer's type, stage and markers):
 * each links to the National Cancer Institute's own summary.
 *
 * Drug names are generic names as lib/health/fda.ts normalises them (lower case, no salt).
 */
import type { Source } from "./risk";
import { drugParts } from "./fda";

export interface Care {
  /** The guideline's approach in a few lines (drugs and everything else). */
  summary: string;
  /** Drugs it recommends as a first choice for most people. */
  first: string[];
  /** Other drugs it recommends (second choices, add-ons, particular groups, or particular stages). */
  also: string[];
  guideline: Source;
}

// Drug classes, as their US-approved members.
const THIAZIDES = ["hydrochlorothiazide", "chlorthalidone", "indapamide"];
const ACE_INHIBITORS = ["benazepril", "captopril", "enalapril", "fosinopril", "lisinopril", "moexipril", "perindopril", "quinapril", "ramipril", "trandolapril"];
const ARBS = ["azilsartan", "candesartan", "eprosartan", "irbesartan", "losartan", "olmesartan", "telmisartan", "valsartan"];
const DHP_CCBS = ["amlodipine", "felodipine", "isradipine", "nicardipine", "nifedipine", "nisoldipine"];
const STATINS = ["atorvastatin", "fluvastatin", "lovastatin", "pitavastatin", "pravastatin", "rosuvastatin", "simvastatin"];
const SGLT2 = ["bexagliflozin", "canagliflozin", "dapagliflozin", "empagliflozin", "ertugliflozin", "sotagliflozin"];
const GLP1 = ["dulaglutide", "exenatide", "liraglutide", "lixisenatide", "semaglutide", "tirzepatide"];
const DPP4 = ["alogliptin", "linagliptin", "saxagliptin", "sitagliptin"];
const INSULINS = ["insulin", "insulin aspart", "insulin degludec", "insulin detemir", "insulin glargine", "insulin glulisine", "insulin human", "insulin lispro"];
const HF_BETA_BLOCKERS = ["bisoprolol", "carvedilol", "metoprolol"];
const BETA_BLOCKERS = ["atenolol", "bisoprolol", "carvedilol", "metoprolol", "nadolol", "nebivolol", "propranolol"];
const DOACS = ["apixaban", "dabigatran", "edoxaban", "rivaroxaban"];
const LAMAS = ["aclidinium", "glycopyrronium", "glycopyrrolate", "revefenacin", "tiotropium", "umeclidinium"];
const LABAS = ["arformoterol", "formoterol", "indacaterol", "olodaterol", "salmeterol", "vilanterol"];
const ICS = ["beclomethasone", "budesonide", "ciclesonide", "fluticasone", "mometasone"];
const ASTHMA_BIOLOGICS = ["benralizumab", "dupilumab", "mepolizumab", "omalizumab", "reslizumab", "tezepelumab"];
const SSRIS = ["citalopram", "escitalopram", "fluoxetine", "paroxetine", "sertraline"];
const SNRIS = ["desvenlafaxine", "duloxetine", "levomilnacipran", "venlafaxine"];
const ANTIPSYCHOTICS = ["aripiprazole", "asenapine", "brexpiprazole", "cariprazine", "chlorpromazine", "clozapine", "fluphenazine", "haloperidol", "iloperidone", "lumateperone", "lurasidone", "olanzapine", "paliperidone", "perphenazine", "quetiapine", "risperidone", "ziprasidone"];
const TRIPTANS = ["almotriptan", "eletriptan", "frovatriptan", "naratriptan", "rizatriptan", "sumatriptan", "zolmitriptan"];
const CGRP = ["atogepant", "eptinezumab", "erenumab", "fremanezumab", "galcanezumab", "rimegepant", "ubrogepant", "zavegepant"];
const NSAIDS = ["celecoxib", "diclofenac", "ibuprofen", "meloxicam", "naproxen"];
const TNF = ["adalimumab", "certolizumab pegol", "etanercept", "golimumab", "infliximab"];
const JAK = ["baricitinib", "tofacitinib", "upadacitinib"];
const BISPHOSPHONATES = ["alendronate", "ibandronate", "risedronate", "zoledronic acid"];
const ALPHA_BLOCKERS = ["alfuzosin", "doxazosin", "silodosin", "tamsulosin", "terazosin"];
const PROSTAGLANDINS = ["bimatoprost", "latanoprost", "latanoprostene bunod", "tafluprost", "travoprost"];
const ANTI_VEGF = ["aflibercept", "bevacizumab", "brolucizumab", "faricimab", "ranibizumab"];
const PDE5 = ["avanafil", "sildenafil", "tadalafil", "vardenafil"];
const ANTIMUSCARINICS = ["darifenacin", "fesoterodine", "oxybutynin", "solifenacin", "tolterodine", "trospium"];
const STIMULANTS = ["amphetamine", "dexmethylphenidate", "dextroamphetamine", "lisdexamfetamine", "methylphenidate"];

export const STANDARD_CARE: Record<string, Care> = {
  hypertension: {
    summary:
      "Lifestyle changes for everyone (less salt, more activity, weight, alcohol). Drugs for all with blood pressure of 140/90 or more, and for some at 130/80: a thiazide-type diuretic, an ACE inhibitor, an ARB or a long-acting calcium channel blocker; at 140/90 or more, two of them in one pill. (Pulmonary hypertension, also in these trials, is treated differently.)",
    first: [...THIAZIDES, ...ACE_INHIBITORS, ...ARBS, ...DHP_CCBS],
    also: ["spironolactone", ...BETA_BLOCKERS],
    guideline: { label: "AHA/ACC high blood pressure guideline, 2025", url: "https://doi.org/10.1161/CIR.0000000000001356" },
  },
  diabetes: {
    summary:
      "For type 2 diabetes: diet, activity and weight management, with drugs chosen for the person: those with proven heart and kidney benefit (an SGLT2 inhibitor or a GLP-1 or GIP/GLP-1 drug) for anyone with or at high risk of heart disease, heart failure or kidney disease, whatever their blood sugar; metformin remains a common start; insulin when needed. (Type 1 diabetes needs insulin.)",
    // Sotagliflozin is an SGLT inhibitor, but the FDA approved it for heart failure, not diabetes.
    first: ["metformin", ...SGLT2.filter((d) => d !== "sotagliflozin"), ...GLP1],
    also: [...DPP4, ...INSULINS, "pioglitazone", "glipizide", "glimepiride", "glyburide"],
    guideline: { label: "American Diabetes Association, Standards of Care in Diabetes 2026, section 9", url: "https://doi.org/10.2337/dc26-S009" },
  },
  heart: {
    summary:
      "For chronic coronary disease: a high-intensity statin and low-dose aspirin for nearly everyone (with a second antiplatelet for a time after a stent or heart attack), beta-blockers or other drugs for angina, an SGLT2 inhibitor or GLP-1 drug with diabetes, and cardiac rehabilitation, exercise and stopping smoking.",
    first: ["atorvastatin", "rosuvastatin", "aspirin"],
    also: [...STATINS, "clopidogrel", "prasugrel", "ticagrelor", ...BETA_BLOCKERS, ...DHP_CCBS, "diltiazem", "verapamil", "nitroglycerin", "isosorbide mononitrate", "isosorbide dinitrate", "ranolazine", "colchicine", "ezetimibe", "evolocumab", "alirocumab", "icosapent ethyl", ...SGLT2, ...GLP1, ...ACE_INHIBITORS, ...ARBS],
    guideline: { label: "AHA/ACC chronic coronary disease guideline, 2023", url: "https://pubmed.ncbi.nlm.nih.gov/37471501/" },
  },
  "heart-failure": {
    summary:
      "For heart failure with a weak pump (reduced ejection fraction), four kinds of drug together: sacubitril-valsartan (or an ACE inhibitor or ARB), a beta-blocker proven in heart failure, a mineralocorticoid antagonist, and an SGLT2 inhibitor; diuretics for fluid; devices for some.",
    first: ["sacubitril", "valsartan", ...HF_BETA_BLOCKERS, "spironolactone", "eplerenone", "dapagliflozin", "empagliflozin"],
    also: [...ACE_INHIBITORS, ...ARBS, "furosemide", "bumetanide", "torsemide", "hydralazine", "isosorbide dinitrate", "ivabradine", "digoxin", "vericiguat", "sotagliflozin"],
    guideline: { label: "AHA/ACC/HFSA heart failure guideline, 2022", url: "https://pubmed.ncbi.nlm.nih.gov/35379503/" },
  },
  afib: {
    summary:
      "Blood thinners for those at raised risk of stroke (by CHA₂DS₂-VASc), a direct oral anticoagulant over warfarin for most; slowing the heart (beta-blockers, diltiazem, verapamil, digoxin) or keeping its rhythm (ablation or rhythm drugs); and treating its causes (weight, alcohol, sleep apnoea).",
    first: DOACS,
    also: ["warfarin", ...BETA_BLOCKERS, "diltiazem", "verapamil", "digoxin", "amiodarone", "dronedarone", "flecainide", "propafenone", "sotalol", "dofetilide"],
    guideline: { label: "ACC/AHA/ACCP/HRS atrial fibrillation guideline, 2023", url: "https://pubmed.ncbi.nlm.nih.gov/38033089/" },
  },
  cholesterol: {
    summary: "Lifestyle first; a statin for those at raised risk (its intensity by the risk); ezetimibe, then a PCSK9 inhibitor, added when LDL cholesterol stays too high in those at highest risk.",
    first: STATINS,
    also: ["ezetimibe", "evolocumab", "alirocumab", "bempedoic acid", "inclisiran"],
    guideline: { label: "AHA/ACC blood cholesterol guideline, 2018", url: "https://pubmed.ncbi.nlm.nih.gov/30586774/" },
  },
  stroke: {
    summary:
      "For a stroke from a clot: clot-busting drugs within 4.5 hours (alteplase or tenecteplase) and removing the clot by catheter for some. Afterwards, to prevent another: an antiplatelet (aspirin, clopidogrel, or both for a few weeks after a minor stroke), a statin, blood pressure control, and an anticoagulant if the heart is in atrial fibrillation.",
    first: ["alteplase", "tenecteplase", "aspirin", "clopidogrel", ...STATINS],
    also: ["dipyridamole", "ticagrelor", ...DOACS, "warfarin"],
    guideline: { label: "AHA/ASA guideline for preventing another stroke, 2021", url: "https://pubmed.ncbi.nlm.nih.gov/34024117/" },
  },
  vte: {
    summary: "Anticoagulation for at least three months: a direct oral anticoagulant over warfarin for most; low molecular weight heparin in some (as in pregnancy).",
    first: DOACS,
    also: ["warfarin", "enoxaparin", "dalteparin", "heparin", "fondaparinux"],
    guideline: { label: "CHEST guideline on blood clots, 2021", url: "https://pubmed.ncbi.nlm.nih.gov/34352278/" },
  },
  pad: {
    summary: "An antiplatelet (aspirin or clopidogrel) and a statin for everyone; low-dose rivaroxaban with aspirin for some; cilostazol and supervised walking for leg pain on walking; stopping smoking.",
    first: ["aspirin", "clopidogrel", ...STATINS],
    also: ["rivaroxaban", "cilostazol", "ezetimibe", "evolocumab", "alirocumab"],
    guideline: { label: "ACC/AHA lower extremity peripheral artery disease guideline, 2024", url: "https://pubmed.ncbi.nlm.nih.gov/38743805/" },
  },
  ckd: {
    summary: "Control of blood pressure and blood sugar; an ACE inhibitor or ARB with albumin in the urine; an SGLT2 inhibitor for most; finerenone for some with type 2 diabetes; a statin.",
    first: [...ACE_INHIBITORS, ...ARBS, "dapagliflozin", "empagliflozin", "canagliflozin"],
    also: ["finerenone", ...STATINS, ...GLP1],
    guideline: { label: "KDIGO chronic kidney disease guideline, 2024", url: "https://pubmed.ncbi.nlm.nih.gov/38490803/" },
  },
  copd: {
    summary:
      "Stopping smoking, vaccines and pulmonary rehabilitation; inhaled long-acting bronchodilators (a LAMA and a LABA together for most with symptoms), an inhaled steroid added for those with flare-ups and high eosinophils; roflumilast, azithromycin or dupilumab for some.",
    first: [...LAMAS, ...LABAS],
    also: [...ICS, "roflumilast", "azithromycin", "dupilumab", "ensifentrine", "albuterol", "ipratropium"],
    guideline: { label: "GOLD report (Global Initiative for Chronic Obstructive Lung Disease)", url: "https://goldcopd.org/" },
  },
  asthma: {
    summary:
      "An inhaled steroid for nearly everyone with persistent asthma; from age 4 with moderate to severe asthma, one inhaler of steroid and formoterol for both daily use and relief; long-acting bronchodilators, montelukast or a biologic for some; albuterol for relief.",
    first: [...ICS, "formoterol"],
    also: ["albuterol", "salmeterol", "vilanterol", "tiotropium", "montelukast", ...ASTHMA_BIOLOGICS],
    guideline: { label: "NAEPP (National Asthma Education and Prevention Program) focused update, 2020", url: "https://www.nhlbi.nih.gov/resources/2020-focused-updates-asthma-management-guidelines" },
  },
  depression: {
    summary:
      "Psychotherapy (such as CBT) or an antidepressant, by the person's choice; any of several second-generation antidepressants to start (none proven better than another); both together for severe, lasting or recurrent depression.",
    first: [...SSRIS, ...SNRIS, "bupropion", "mirtazapine", "vilazodone", "vortioxetine"],
    also: ["trazodone", "aripiprazole", "brexpiprazole", "quetiapine", "lithium", "esketamine", "ketamine", "nortriptyline", "amitriptyline", "zuranolone"],
    guideline: { label: "VA/DoD major depressive disorder guideline, 2022", url: "https://www.healthquality.va.gov/guidelines/MH/mdd/" },
  },
  dementia: {
    summary:
      "For Alzheimer's: cholinesterase inhibitors (donepezil, rivastigmine, galantamine) and memantine ease symptoms for a while; for early Alzheimer's with amyloid confirmed, the antibodies lecanemab or donanemab slow decline somewhat, with brain-swelling risks; support for the person and their carers.",
    first: ["donepezil", "rivastigmine", "galantamine", "memantine"],
    also: ["lecanemab", "donanemab"],
    guideline: { label: "National Institute on Aging: how Alzheimer's is treated", url: "https://www.nia.nih.gov/health/alzheimers-treatment/how-alzheimers-disease-treated" },
  },
  parkinsons: {
    summary: "Levodopa (with carbidopa) for most when symptoms start to get in the way; dopamine agonists or MAO-B inhibitors for some; exercise and physical therapy.",
    first: ["levodopa", "carbidopa"],
    also: ["pramipexole", "ropinirole", "rotigotine", "rasagiline", "selegiline", "safinamide", "amantadine", "entacapone", "opicapone"],
    guideline: { label: "American Academy of Neurology guideline on early Parkinson's disease, 2021", url: "https://pubmed.ncbi.nlm.nih.gov/34782410/" },
  },
  migraine: {
    summary:
      "For an attack: an NSAID or acetaminophen for mild ones, a triptan for moderate to severe, or a gepant or lasmiditan if triptans fail or don't suit. To prevent them (if frequent): topiramate, valproate, a beta-blocker, or a CGRP antibody or gepant; botulinum toxin for chronic migraine.",
    first: [...TRIPTANS, ...NSAIDS, "acetaminophen", "aspirin", "topiramate", "propranolol", "metoprolol"],
    also: [...CGRP, "lasmiditan", "divalproex", "valproate", "timolol", "amitriptyline", "venlafaxine", "candesartan", "onabotulinumtoxina"],
    guideline: { label: "American Headache Society consensus statement, 2021", url: "https://pubmed.ncbi.nlm.nih.gov/34160823/" },
  },
  rheumatoid: {
    summary: "Methotrexate first for most (with a short course of a steroid if needed); then a biologic (such as a TNF inhibitor) or a JAK inhibitor if it isn't enough; aiming for remission or low activity.",
    first: ["methotrexate"],
    also: ["hydroxychloroquine", "sulfasalazine", "leflunomide", ...TNF, "abatacept", "tocilizumab", "sarilumab", "rituximab", ...JAK, "prednisone"],
    guideline: { label: "American College of Rheumatology rheumatoid arthritis guideline, 2021", url: "https://pubmed.ncbi.nlm.nih.gov/34101376/" },
  },
  osteoarthritis: {
    summary: "Exercise, weight loss and self-management first; NSAIDs (topical for the knee, or by mouth), steroid injections into the joint; tramadol or duloxetine for some; not other opioids.",
    first: NSAIDS,
    also: ["triamcinolone", "tramadol", "duloxetine", "acetaminophen"],
    guideline: { label: "American College of Rheumatology/Arthritis Foundation osteoarthritis guideline, 2019", url: "https://pubmed.ncbi.nlm.nih.gov/31908149/" },
  },
  gout: {
    summary: "To lower uric acid in those with frequent flares or tophi: allopurinol first, raised to target; febuxostat or probenecid otherwise. For a flare: colchicine, an NSAID or a steroid.",
    first: ["allopurinol", "colchicine"],
    also: ["febuxostat", "probenecid", "pegloticase", ...NSAIDS, "prednisone"],
    guideline: { label: "American College of Rheumatology gout guideline, 2020", url: "https://pubmed.ncbi.nlm.nih.gov/32391934/" },
  },
  osteoporosis: {
    summary: "For postmenopausal women at high risk of fracture: a bisphosphonate first; denosumab otherwise; for the highest risk, a bone-building drug (teriparatide, abaloparatide, romosozumab) first; calcium, vitamin D and exercise.",
    first: BISPHOSPHONATES,
    also: ["denosumab", "teriparatide", "abaloparatide", "romosozumab", "raloxifene"],
    guideline: { label: "Endocrine Society osteoporosis guideline, 2019 (updated 2020)", url: "https://pubmed.ncbi.nlm.nih.gov/30907953/" },
  },
  hiv: {
    summary:
      "Treatment for everyone with HIV, as soon as possible: for most, an integrase inhibitor (bictegravir or dolutegravir) with one or two NRTIs (emtricitabine or lamivudine with tenofovir), often in one pill; long-acting injections for some later. To prevent HIV: PrEP.",
    first: ["bictegravir", "dolutegravir", "emtricitabine", "lamivudine", "tenofovir alafenamide", "tenofovir disoproxil"],
    also: ["darunavir", "cobicistat", "ritonavir", "raltegravir", "rilpivirine", "cabotegravir", "doravirine", "efavirenz", "lenacapavir"],
    guideline: { label: "US DHHS guidelines for antiretroviral therapy in adults: what to start", url: "https://clinicalinfo.hiv.gov/en/guidelines/hiv-clinical-guidelines-adult-and-adolescent-arv/what-start-initial-combination-regimens" },
  },
  "hep-c": {
    summary: "A pangenotypic direct-acting antiviral for 8 to 12 weeks, curing over 95%: glecaprevir-pibrentasvir or sofosbuvir-velpatasvir.",
    first: ["glecaprevir", "pibrentasvir", "sofosbuvir", "velpatasvir"],
    also: ["voxilaprevir", "ledipasvir", "elbasvir", "grazoprevir"],
    guideline: { label: "AASLD-IDSA hepatitis C guidance", url: "https://www.hcvguidelines.org/" },
  },
  "hep-b": {
    summary: "For chronic hepatitis B needing treatment: entecavir, tenofovir disoproxil or tenofovir alafenamide (peginterferon for a few); vaccination to prevent it.",
    first: ["entecavir", "tenofovir disoproxil", "tenofovir alafenamide"],
    also: ["peginterferon alfa-2a"],
    guideline: { label: "AASLD hepatitis B guidance, 2018", url: "https://pubmed.ncbi.nlm.nih.gov/29405329/" },
  },
  tb: {
    summary: "For active, drug-susceptible TB: isoniazid, rifampin, pyrazinamide and ethambutol for two months, then isoniazid and rifampin for four (or a 4-month rifapentine-moxifloxacin regimen for some).",
    first: ["isoniazid", "rifampin", "pyrazinamide", "ethambutol"],
    also: ["rifapentine", "moxifloxacin", "rifabutin", "bedaquiline", "pretomanid", "linezolid"],
    guideline: { label: "ATS/CDC/IDSA guideline for drug-susceptible tuberculosis, 2016", url: "https://pubmed.ncbi.nlm.nih.gov/27516382/" },
  },
  covid: {
    summary: "For people at high risk of severe COVID-19, early antivirals (nirmatrelvir-ritonavir, remdesivir, or molnupiravir); in hospital with low oxygen, dexamethasone, with remdesivir and, for some, baricitinib or tocilizumab.",
    first: ["nirmatrelvir", "ritonavir", "remdesivir", "dexamethasone"],
    also: ["molnupiravir", "baricitinib", "tocilizumab"],
    guideline: { label: "IDSA COVID-19 treatment guideline", url: "https://www.idsociety.org/practice-guideline/covid-19-guideline-treatment-and-management/" },
  },
  influenza: {
    summary: "Antivirals as soon as possible for anyone in hospital or at high risk of complications: oseltamivir (or baloxavir, zanamivir, peramivir); a flu vaccine every year to prevent it.",
    first: ["oseltamivir"],
    also: ["baloxavir", "zanamivir", "peramivir"],
    guideline: { label: "CDC: influenza antiviral medications, summary for clinicians", url: "https://www.cdc.gov/flu/hcp/antivirals/summary-clinicians.html" },
  },
  pneumonia: {
    summary:
      "For pneumonia caught in the community: amoxicillin or doxycycline for healthy adults at home (a macrolide where resistance is low); a beta-lactam with a macrolide, or a respiratory fluoroquinolone, with other illnesses or in hospital.",
    first: ["amoxicillin", "doxycycline", "azithromycin", "ceftriaxone"],
    also: ["clarithromycin", "clavulanate", "cefpodoxime", "cefuroxime", "ampicillin", "sulbactam", "levofloxacin", "moxifloxacin"],
    guideline: { label: "ATS/IDSA community-acquired pneumonia guideline, 2019", url: "https://pubmed.ncbi.nlm.nih.gov/31573350/" },
  },
  uti: {
    summary: "For uncomplicated bladder infections in women: nitrofurantoin, trimethoprim-sulfamethoxazole (where resistance is low) or fosfomycin; others for kidney infections or resistance.",
    first: ["nitrofurantoin", "trimethoprim", "sulfamethoxazole", "fosfomycin"],
    also: ["pivmecillinam", "ciprofloxacin", "levofloxacin", "cephalexin"],
    guideline: { label: "IDSA guideline on uncomplicated cystitis and pyelonephritis in women, 2010", url: "https://pubmed.ncbi.nlm.nih.gov/21292654/" },
  },
  alcohol: {
    summary: "Naltrexone or acamprosate first for moderate to severe alcohol use disorder; disulfiram, topiramate or gabapentin if those don't suit; with counselling or mutual help.",
    first: ["naltrexone", "acamprosate"],
    also: ["disulfiram", "topiramate", "gabapentin"],
    guideline: { label: "American Psychiatric Association guideline on alcohol use disorder medicines, 2018", url: "https://pubmed.ncbi.nlm.nih.gov/29301420/" },
  },
  opioid: {
    summary: "Medicine for opioid use disorder: buprenorphine, methadone or extended-release naltrexone, for as long as it helps, with other support; naloxone to reverse an overdose.",
    first: ["buprenorphine", "methadone", "naltrexone"],
    also: ["naloxone", "lofexidine"],
    guideline: { label: "ASAM national practice guideline for opioid use disorder, 2020", url: "https://pubmed.ncbi.nlm.nih.gov/32209915/" },
  },
  tobacco: {
    summary: "Counselling with a medicine to stop smoking: varenicline, nicotine replacement (a patch with a faster form), or bupropion.",
    first: ["varenicline", "nicotine"],
    also: ["bupropion"],
    guideline: { label: "US Preventive Services Task Force: tobacco smoking cessation in adults, 2021", url: "https://pubmed.ncbi.nlm.nih.gov/33464343/" },
  },
  obesity: {
    summary:
      "With lifestyle changes, long-term medicine for adults with obesity (or overweight with a related illness) who need more: semaglutide, liraglutide, phentermine-topiramate or naltrexone-bupropion (tirzepatide, approved later, is also used); surgery for some.",
    first: ["semaglutide", "phentermine", "topiramate"],
    also: ["liraglutide", "naltrexone", "bupropion", "tirzepatide", "orlistat"],
    guideline: { label: "American Gastroenterological Association obesity drug guideline, 2022", url: "https://pubmed.ncbi.nlm.nih.gov/36273831/" },
  },
  schizophrenia: {
    summary: "An antipsychotic medicine for everyone with schizophrenia, kept up if it helps; clozapine when two others haven't worked or for persistent suicide risk; therapy, family support and help with work and housing.",
    first: ANTIPSYCHOTICS,
    also: ["xanomeline", "trospium"],
    guideline: { label: "American Psychiatric Association schizophrenia guideline, 2020", url: "https://pubmed.ncbi.nlm.nih.gov/32867516/" },
  },
  bipolar: {
    summary: "For mania: lithium, quetiapine, valproate or another antipsychotic; for bipolar depression: quetiapine, lurasidone, lithium or lamotrigine; to prevent episodes, lithium is first among several; with psychotherapy.",
    first: ["lithium", "quetiapine", "divalproex", "valproate", "lurasidone", "lamotrigine"],
    also: ["aripiprazole", "asenapine", "cariprazine", "olanzapine", "paliperidone", "risperidone", "ziprasidone", "lumateperone"],
    guideline: { label: "CANMAT/ISBD bipolar disorder guideline, 2018", url: "https://pubmed.ncbi.nlm.nih.gov/29536616/" },
  },
  adhd: {
    summary: "For school-age children and teenagers: an FDA-approved ADHD medicine (stimulants first) with behavioural support; behavioural therapy first for preschoolers.",
    first: STIMULANTS,
    also: ["atomoxetine", "guanfacine", "clonidine", "viloxazine"],
    guideline: { label: "American Academy of Pediatrics ADHD guideline, 2019", url: "https://pubmed.ncbi.nlm.nih.gov/31570648/" },
  },
  ptsd: {
    summary: "Trauma-focused psychotherapy first (prolonged exposure, cognitive processing therapy, EMDR); otherwise sertraline, paroxetine or venlafaxine.",
    first: ["sertraline", "paroxetine", "venlafaxine"],
    also: ["fluoxetine"],
    guideline: { label: "VA/DoD PTSD guideline, 2023", url: "https://www.healthquality.va.gov/guidelines/MH/ptsd/" },
  },
  insomnia: {
    summary: "Cognitive behavioural therapy for insomnia (CBT-I) first; a medicine for a short time, by shared decision, if it isn't enough.",
    first: [],
    also: ["suvorexant", "lemborexant", "daridorexant", "zolpidem", "eszopiclone", "zaleplon", "doxepin", "ramelteon"],
    guideline: { label: "American College of Physicians insomnia guideline, 2016", url: "https://pubmed.ncbi.nlm.nih.gov/27136449/" },
  },
  bph: {
    summary: "For bothersome symptoms: an alpha blocker; a 5-alpha reductase inhibitor for a large prostate (or both); tadalafil; procedures for some.",
    first: ALPHA_BLOCKERS,
    also: ["finasteride", "dutasteride", "tadalafil", ...ANTIMUSCARINICS, "mirabegron", "vibegron"],
    guideline: { label: "American Urological Association BPH guideline, 2021 (amended 2023)", url: "https://pubmed.ncbi.nlm.nih.gov/34384237/" },
  },
  bladder: {
    summary: "For overactive bladder: bladder training and pelvic floor exercises first; a beta-3 agonist (mirabegron, vibegron) or an antimuscarinic; botulinum toxin or nerve stimulation for some.",
    first: ["mirabegron", "vibegron", ...ANTIMUSCARINICS],
    also: ["onabotulinumtoxina"],
    guideline: { label: "AUA/SUFU overactive bladder guideline, 2024", url: "https://www.auanet.org/guidelines-and-quality/guidelines/overactive-bladder-(oab)-guideline" },
  },
  erectile: {
    summary: "A PDE5 inhibitor (sildenafil, tadalafil, vardenafil, avanafil) for most, with attention to heart health; other treatments if those don't work.",
    first: PDE5,
    also: ["alprostadil"],
    guideline: { label: "American Urological Association erectile dysfunction guideline, 2018", url: "https://pubmed.ncbi.nlm.nih.gov/29746858/" },
  },
  glaucoma: {
    summary: "Lowering eye pressure: prostaglandin eye drops (or laser trabeculoplasty) first; other drops (timolol, brimonidine, dorzolamide, netarsudil) added; surgery if needed.",
    first: PROSTAGLANDINS,
    also: ["timolol", "brimonidine", "dorzolamide", "brinzolamide", "netarsudil"],
    guideline: { label: "American Academy of Ophthalmology primary open-angle glaucoma Preferred Practice Pattern", url: "https://www.aao.org/education/preferred-practice-pattern/primary-open-angle-glaucoma-ppp" },
  },
  amd: {
    summary: "For wet (neovascular) macular degeneration: injections of an anti-VEGF drug into the eye; for intermediate dry disease, AREDS2 vitamins; complement inhibitors for some with geographic atrophy.",
    first: ANTI_VEGF,
    also: ["pegcetacoplan", "avacincaptad pegol"],
    guideline: { label: "American Academy of Ophthalmology age-related macular degeneration Preferred Practice Pattern", url: "https://www.aao.org/education/preferred-practice-pattern/age-related-macular-degeneration-ppp" },
  },
  "gestational-diabetes": {
    summary: "Diet and activity first; insulin when medicine is needed (metformin or glyburide pass to the baby and are second choices).",
    first: INSULINS,
    also: ["metformin", "glyburide"],
    guideline: { label: "American Diabetes Association, Standards of Care in Diabetes 2026, section 15 (pregnancy)", url: "https://doi.org/10.2337/dc26-S015" },
  },
  preeclampsia: {
    summary: "Low-dose aspirin from 12 weeks for women at high risk, to prevent it; with pre-eclampsia, close watching, labetalol or nifedipine (or hydralazine) for severe high blood pressure, magnesium sulfate to prevent seizures, and timely delivery.",
    first: ["aspirin", "magnesium sulfate", "labetalol", "nifedipine"],
    also: ["hydralazine"],
    guideline: { label: "ACOG Practice Bulletin 222, gestational hypertension and preeclampsia, 2020", url: "https://pubmed.ncbi.nlm.nih.gov/32443079/" },
  },
  pph: {
    summary: "Oxytocin to prevent and treat bleeding after birth, with tranexamic acid early; other drugs that tighten the womb (methylergonovine, carboprost, misoprostol) if bleeding goes on.",
    first: ["oxytocin", "tranexamic acid"],
    also: ["methylergonovine", "carboprost", "misoprostol"],
    guideline: { label: "ACOG Practice Bulletin 183, postpartum hemorrhage, 2017", url: "https://pubmed.ncbi.nlm.nih.gov/28937571/" },
  },
  "sickle-cell": {
    summary: "Hydroxyurea for most with the commonest forms (fewer pain crises and chest syndromes), from 9 months of age; transfusions to prevent stroke in children at risk; penicillin and vaccines in childhood.",
    first: ["hydroxyurea"],
    also: ["l-glutamine"],
    guideline: { label: "NHLBI expert panel on sickle cell disease, 2014", url: "https://pubmed.ncbi.nlm.nih.gov/25203083/" },
  },
};

/** The trials' cancers, with the National Cancer Institute's page on each (its treatment summaries are reached from there). */
export const CANCER_PAGES: Record<string, string> = {
  "lung-cancer": "lung",
  "breast-cancer": "breast",
  "colorectal-cancer": "colorectal",
  "prostate-cancer": "prostate",
  "pancreatic-cancer": "pancreatic",
  "stomach-cancer": "stomach",
  "liver-cancer": "liver",
  "esophageal-cancer": "esophageal",
  leukemia: "leukemia",
  lymphoma: "lymphoma",
  myeloma: "myeloma",
  "ovarian-cancer": "ovarian",
  "cervical-cancer": "cervical",
  "uterine-cancer": "uterine",
  "bladder-cancer": "bladder",
  "kidney-cancer": "kidney",
  "brain-cancer": "brain",
  melanoma: "skin",
  "skin-cancer": "skin",
  "thyroid-cancer": "thyroid",
  "head-neck-cancer": "head-and-neck",
};
export const cancerPage = (condition: string) => (CANCER_PAGES[condition] ? `https://www.cancer.gov/types/${CANCER_PAGES[condition]}` : null);

/** Where a trial's treatment stands in its condition's guideline: a first choice, recommended, or not among its drugs (null:
 * no guideline here, or nothing in it that's a drug). Every drug in it must be one the guideline recommends. */
export function careOf(condition: string, label: string): "first" | "also" | "not" | null {
  const care = STANDARD_CARE[condition];
  const parts = drugParts(label);
  if (!care || !parts.length) return null;
  const first = new Set(care.first);
  const any = new Set([...care.first, ...care.also]);
  if (parts.every((p) => first.has(p))) return "first";
  if (parts.every((p) => any.has(p))) return "also";
  return "not";
}

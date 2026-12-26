"""The foods and the words that find them in PubMed: what each food's papers are called, and what to leave out."""

# food id -> (label, title terms, title exclusions)
FOODS = {
    "wholegrain": (
        "Whole grains",
        '"whole grain*"[ti] OR "whole-grain*"[ti] OR "wholegrain*"[ti] OR cereal*[ti] OR oat[ti] OR oats[ti] OR barley[ti] OR rye[ti] OR "brown rice"[ti]',
        "cerealblock[ti]",
    ),
    "refined": (
        "Refined grains and white rice",
        '"refined grain*"[ti] OR "white rice"[ti] OR "rice consumption"[ti] OR "rice intake"[ti] OR "white bread"[ti] OR noodle*[ti] OR "bread consumption"[ti] OR "refined carbohydrate*"[ti]',
        "",
    ),
    "veg": (
        "Vegetables",
        "vegetable*[ti] OR cruciferous[ti] OR tomato*[ti] OR allium[ti] OR garlic[ti] OR onion*[ti] OR spinach[ti] OR broccoli[ti] OR carrot*[ti]",
        '"vegetable oil*"[ti] OR "vegetable fat*"[ti]',
    ),
    "fruit": (
        "Fruit",
        "fruit[ti] OR fruits[ti] OR berries[ti] OR berry[ti] OR blueberr*[ti] OR citrus[ti] OR apple[ti] OR apples[ti] OR banana*[ti] OR grape*[ti] OR avocado*[ti]",
        '"fruit fly"[ti] OR "monk fruit"[ti]',
    ),
    "potato": ("Potatoes", 'potato*[ti] OR "french fries"[ti] OR "fried food*"[ti] OR "fried-food*"[ti]', '"sweet potato virus"[ti]'),
    "nuts": (
        "Nuts",
        "nut[ti] OR nuts[ti] OR peanut*[ti] OR walnut*[ti] OR almond*[ti] OR pistachio*[ti] OR hazelnut*[ti] OR cashew*[ti]",
        '"betel nut"[ti] OR "areca nut"[ti] OR allerg*[ti] OR "betel-nut"[ti]',
    ),
    "legumes": (
        "Beans and lentils",
        'legume*[ti] OR pulses[ti] OR bean[ti] OR beans[ti] OR lentil*[ti] OR chickpea*[ti] OR "dietary pulse*"[ti]',
        "soybean*[ti]",
    ),
    "soy": ("Soy", "soy[ti] OR soya[ti] OR soybean*[ti] OR soyfood*[ti] OR tofu[ti] OR isoflavone*[ti] OR natto[ti]", '"soybean oil"[ti] OR allerg*[ti]'),
    "eggs": (
        "Eggs",
        '"egg consumption"[ti] OR "egg intake"[ti] OR eggs[ti] OR "dietary cholesterol"[ti] OR (egg[ti] AND (diet*[ti] OR eating[ti] OR breakfast[ti] OR whole[ti]))',
        "schistosom*[ti] OR allerg*[ti] OR parasit*[ti] OR oocyte*[ti] OR donor*[ti]",
    ),
    "dairy": (
        "Milk, yoghurt and cheese",
        'dairy[ti] OR "milk consumption"[ti] OR "milk intake"[ti] OR milk[ti] OR yogurt[ti] OR yoghurt[ti] OR cheese[ti] OR "fermented milk"[ti]',
        '"breast milk"[ti] OR "human milk"[ti] OR "mother*s milk"[ti] OR allerg*[ti] OR breastfe*[ti] OR preterm[ti] OR infant*[ti]',
    ),
    "fish": (
        "Fish",
        '"fish consumption"[ti] OR "fish intake"[ti] OR seafood[ti] OR "oily fish"[ti] OR "fatty fish"[ti] OR "eating fish"[ti] OR shellfish[ti] OR (fish[ti] AND (diet*[ti] OR eat*[ti] OR food*[ti]))',
        '"fish oil*"[ti] OR zebrafish[ti] OR allerg*[ti]',
    ),
    "poultry": (
        "Chicken and other poultry",
        'poultry[ti] OR chicken[ti] OR "white meat"[ti]',
        "influenza[ti] OR worker*[ti] OR campylobacter*[ti] OR salmonella[ti] OR allerg*[ti]",
    ),
    "redmeat": (
        "Red meat",
        '"red meat*"[ti] OR beef[ti] OR pork[ti] OR "meat consumption"[ti] OR "meat intake"[ti] OR "eating meat"[ti] OR "unprocessed red"[ti] OR (meat[ti] AND (diet*[ti] OR risk[ti]))',
        "tenderizer[ti] OR allerg*[ti]",
    ),
    "procmeat": (
        "Processed meat",
        '"processed meat*"[ti] OR bacon[ti] OR sausage*[ti] OR ham[ti] OR "cured meat*"[ti] OR nitrite*[ti] OR "processed red meat*"[ti]',
        '"HAM/TSP"[ti] OR "HTLV*"[ti] OR inhal*[ti]',
    ),
    "ssb": (
        "Sugary drinks",
        '"sugar-sweetened"[ti] OR "sugar sweetened"[ti] OR "soft drink*"[ti] OR soda[ti] OR "sweetened beverage*"[ti] OR "sugary drink*"[ti] OR "sugary beverage*"[ti] OR "fruit juice*"[ti] OR "added sugar*"[ti] OR fructose[ti]',
        '"fructose-1"[ti] OR hereditary[ti] OR "lime"[ti]',
    ),
    "asb": (
        "Diet drinks and sweeteners",
        '"artificially sweetened"[ti] OR "artificially-sweetened"[ti] OR sweetener*[ti] OR aspartame[ti] OR "diet soda"[ti] OR "diet drink*"[ti] OR "diet beverage*"[ti] OR sucralose[ti]',
        "",
    ),
    "coffee": ("Coffee", 'coffee[ti] OR "caffeine intake"[ti] OR "caffeine consumption"[ti] OR decaffeinated[ti]', "preterm[ti] OR pregnan*[ti] OR ileus[ti]"),
    "tea": (
        "Tea",
        '"green tea"[ti] OR "black tea"[ti] OR "tea consumption"[ti] OR "tea intake"[ti] OR "tea drinking"[ti] OR (tea[ti] AND risk[ti])',
        '"tea tree"[ti] OR "TEA domain"[ti]',
    ),
    "alcohol": (
        "Alcohol",
        '("alcohol consumption"[ti] OR "alcohol intake"[ti] OR "alcohol drinking"[ti] OR "moderate drinking"[ti] OR wine[ti] OR beer[ti] OR "moderate alcohol"[ti] OR "binge drinking"[ti]) AND (mortality[ti] OR death*[ti] OR coronary[ti] OR cardiovascular[ti] OR stroke[ti] OR diabetes[ti] OR cancer*[ti] OR hypertension[ti] OR "blood pressure"[ti] OR dementia[ti] OR "heart failure"[ti] OR "atrial fibrillation"[ti] OR "heart disease"[ti] OR infarction[ti])',
        "fetal[ti]",
    ),
    "chocolate": ("Chocolate and cocoa", "chocolate[ti] OR cocoa[ti] OR candy[ti]", "cyst*[ti]"),
    "oliveoil": ("Olive oil", '"olive oil"[ti]', ""),
    "butter": (
        "Butter and seed oils",
        'butter[ti] OR margarine[ti] OR "vegetable oil*"[ti] OR "seed oil*"[ti] OR "canola oil"[ti] OR "sunflower oil"[ti] OR "corn oil"[ti] OR "palm oil"[ti] OR "coconut oil"[ti] OR "cooking oil*"[ti] OR "soybean oil"[ti]',
        '"peanut butter"[ti] OR parenteral[ti] OR capsulation[ti]',
    ),
    "upf": ("Ultra-processed food", '"ultra-processed"[ti] OR ultraprocessed[ti] OR "fast food*"[ti] OR "fast-food*"[ti]', ""),
    "salt": (
        "Salt and potassium",
        '"sodium intake"[ti] OR "salt intake"[ti] OR "dietary sodium"[ti] OR "dietary salt"[ti] OR "sodium excretion"[ti] OR "potassium intake"[ti] OR "potassium excretion"[ti] OR "salt substitut*"[ti] OR "sodium reduction"[ti] OR "salt reduction"[ti] OR "dietary potassium"[ti] OR "low-sodium"[ti] OR "low sodium"[ti] OR "adding salt"[ti]',
        "",
    ),
    "fibre": (
        "Fibre",
        '"dietary fiber"[ti] OR "dietary fibre"[ti] OR "fiber intake"[ti] OR "fibre intake"[ti] OR "cereal fiber"[ti] OR "cereal fibre"[ti] OR psyllium[ti] OR "high-fiber"[ti] OR "high-fibre"[ti] OR "beta-glucan"[ti]',
        '"muscle fiber*"[ti]',
    ),
    "satfat": (
        "Saturated and other fats",
        '"saturated fat*"[ti] OR "dietary fat*"[ti] OR "fat intake"[ti] OR "trans fat*"[ti] OR "linoleic acid"[ti] OR "polyunsaturated fat*"[ti] OR "low-fat diet*"[ti] OR "low fat diet*"[ti]',
        '"n-3"[ti] OR "omega-3"[ti] OR conjugated[ti] OR mice[ti]',
    ),
    "omega3": (
        "Fish oil and omega-3",
        '"omega-3"[ti] OR "n-3 fatty"[ti] OR "n-3 polyunsaturated"[ti] OR "fish oil*"[ti] OR "marine n-3"[ti] OR eicosapentaenoic[ti] OR docosahexaenoic[ti]',
        "infant*[ti] OR preterm[ti] OR parenteral[ti]",
    ),
    "med": (
        "Mediterranean diet",
        '"mediterranean diet*"[ti] OR "mediterranean-style"[ti] OR "mediterranean dietary"[ti] OR (mediterranean[ti] AND diet*[ti])',
        "",
    ),
    "dash": (
        "DASH diet and diet quality scores",
        '"DASH diet"[ti] OR "dietary approaches to stop hypertension"[ti] OR "DASH-style"[ti] OR "healthy eating index"[ti] OR "diet quality"[ti] OR (DASH[ti] AND diet*[ti])',
        "",
    ),
    "plant": (
        "Plant-based and vegetarian diets",
        'vegetarian*[ti] OR vegan*[ti] OR "plant-based"[ti] OR pescatarian*[ti] OR "meat-free"[ti]',
        "drug*[ti] OR vaccine*[ti]",
    ),
    "lowcarb": (
        "Low-carbohydrate diets",
        '"low-carbohydrate"[ti] OR "low carbohydrate"[ti] OR ketogenic[ti] OR "carbohydrate intake"[ti] OR "low-carb*"[ti] OR "carbohydrate restriction"[ti]',
        "epilep*[ti] OR seizure*[ti] OR glut1[ti]",
    ),
    "lowgi": ("Glycaemic index and load", '"glycemic index"[ti] OR "glycaemic index"[ti] OR "glycemic load"[ti] OR "glycaemic load"[ti]', ""),
    "fasting": (
        "Intermittent fasting",
        '"intermittent fasting"[ti] OR "time-restricted eating"[ti] OR "time-restricted feeding"[ti] OR "alternate-day fasting"[ti] OR "alternate day fasting"[ti] OR "time restricted eating"[ti]',
        "mice[ti] OR rat[ti] OR rats[ti]",
    ),
}
HARD = '(mortality[tiab] OR death[tiab] OR cardiovascular[tiab] OR coronary[tiab] OR stroke[tiab] OR "type 2 diabetes"[tiab] OR "diabetes mellitus"[tiab] OR cancer[tiab] OR carcinoma[tiab] OR hypertension[tiab] OR "heart failure"[tiab] OR "atrial fibrillation"[tiab] OR dementia[tiab] OR "cognitive decline"[tiab] OR obesity[tiab] OR fracture*[tiab] OR depression[tiab])'
COH = '(cohort*[tiab] OR prospective*[tiab] OR "case-cohort"[tiab] OR "follow-up"[tiab] OR "followed up"[tiab] OR "followed for"[tiab])'
EFF = '("hazard ratio*"[tiab] OR "relative risk*"[tiab] OR "risk ratio*"[tiab] OR "odds ratio*"[tiab] OR "rate ratio*"[tiab] OR HR[tiab] OR HRs[tiab] OR RR[tiab])'
NOTREV = '("meta-analysis"[pt] OR "systematic review"[pt] OR review[pt] OR comment[pt] OR editorial[pt] OR "meta-analysis"[ti] OR "systematic review"[ti] OR mendelian[tiab])'
MARK = '(cholesterol[tiab] OR LDL[tiab] OR "blood pressure"[tiab] OR weight[tiab] OR "body mass index"[tiab] OR glucose[tiab] OR insulin[tiab] OR HbA1c[tiab] OR triglyceride*[tiab] OR adenoma*[tiab])'


def query(food, kind):
    """The PubMed search for a food's cohort studies ("cohort"), randomised trials ("trial") or genetic studies ("gene")."""
    l, t, x = FOODS[food]
    b = f"({t})" + (f" NOT ({x})" if x else "") + " AND english[la] AND 1980:2026[dp] AND hasabstract"
    if kind == "cohort":
        return f'({b}) AND {COH} AND {HARD} AND {EFF} NOT {NOTREV} NOT "randomized controlled trial"[pt]'
    if kind == "trial":
        return f'({b}) AND "randomized controlled trial"[pt] AND ({HARD} OR {MARK}) AND humans[mh]'
    if kind == "gene":
        return f'({b}) AND "mendelian random*"[tiab] AND {HARD}'


def review_query(k):
    """The PubMed search for one of the 41 review topics."""
    return f"({REVIEWS[k][2]}) AND {REVIEW_OUTCOMES} AND {REVIEW_KIND} AND {REVIEW_DESIGN} AND {REVIEW_LIMITS}"


# --- the reviews: 41 searches, one for each diet, food, drink and nutrient
# exposure id -> (group, label, PubMed terms in title)
REVIEWS = {
    # dietary patterns
    "mediterranean": ("pattern", "Mediterranean diet", "mediterranean[ti]"),
    "dash": ("pattern", "DASH diet", '"DASH"[ti] OR "dietary approaches to stop hypertension"[ti]'),
    "mind": ("pattern", "MIND diet", '"MIND diet"[tiab] OR "mediterranean-DASH intervention"[tiab]'),
    "vegetarian": ("pattern", "Vegetarian and vegan diets", "vegetarian*[ti] OR vegan*[ti]"),
    "plantbased": ("pattern", "Plant-based diet indices", '"plant-based"[ti] OR "plant based"[ti]'),
    "lowcarb": (
        "pattern",
        "Low-carbohydrate and ketogenic diets",
        '"low-carbohydrate"[ti] OR "low carbohydrate"[ti] OR ketogenic[ti] OR "carbohydrate intake"[ti] OR "dietary carbohydrate"[ti]',
    ),
    "lowfat": ("pattern", "Low-fat diets", '"low-fat"[ti] OR "low fat"[ti] OR "fat reduction"[ti] OR "total fat"[ti]'),
    "quality": ("pattern", "Diet quality scores (HEI, AHEI)", '"diet quality"[ti] OR "healthy eating index"[ti] OR "dietary quality"[ti]'),
    "patterns": ("pattern", "Dietary patterns (prudent, Western)", '"dietary pattern*"[ti] OR "western diet*"[ti] OR "dietary score*"[ti]'),
    "nordic": ("pattern", "Nordic diet", "nordic[ti]"),
    "portfolio": ("pattern", "Portfolio diet", "portfolio[ti] AND diet*[ti]"),
    "planetary": ("pattern", "EAT-Lancet planetary health diet", '"EAT-Lancet"[ti] OR "planetary health"[ti]'),
    "inflammatory": ("pattern", "Dietary inflammatory index", '"inflammatory index"[ti] OR "inflammatory potential"[ti]'),
    "gi": ("pattern", "Glycaemic index and load", '"glycemic index"[ti] OR "glycaemic index"[ti] OR "glycemic load"[ti] OR "glycaemic load"[ti]'),
    "fasting": ("pattern", "Intermittent fasting, time-restricted eating", '"intermittent fasting"[ti] OR "time-restricted"[ti] OR "breakfast"[ti]'),
    "upf": ("pattern", "Ultra-processed food", '"ultra-processed"[ti] OR "ultraprocessed"[ti]'),
    # foods
    "fruitveg": (
        "food",
        "Fruit and vegetables",
        "fruit*[ti] OR vegetable*[ti] OR berries[ti] OR berry[ti] OR citrus[ti] OR cruciferous[ti] OR tomato*[ti] OR allium[ti] OR garlic[ti]",
    ),
    "potatoes": ("food", "Potatoes and fried foods", 'potato*[ti] OR "fried food*"[ti] OR "fried-food*"[ti]'),
    "wholegrain": (
        "food",
        "Whole and refined grains",
        '"whole grain*"[ti] OR "whole-grain*"[ti] OR "wholegrain*"[ti] OR "refined grain*"[ti] OR cereal*[ti] OR "rice consumption"[ti] OR "white rice"[ti]',
    ),
    "legumes": (
        "food",
        "Beans, lentils and soy",
        "legume*[ti] OR pulses[ti] OR beans[ti] OR soy[ti] OR soya[ti] OR soyfood*[ti] OR tofu[ti] OR isoflavone*[ti]",
    ),
    "nuts": ("food", "Nuts and peanuts", "nut[ti] OR nuts[ti] OR peanut*[ti] OR walnut*[ti] OR almond*[ti]"),
    "oils": (
        "food",
        "Olive oil, seed oils and butter",
        '"olive oil"[ti] OR "vegetable oil*"[ti] OR "seed oil*"[ti] OR butter[ti] OR "coconut oil"[ti] OR "palm oil"[ti] OR "cooking oil*"[ti]',
    ),
    "dairy": ("food", "Dairy: milk, yoghurt, cheese", 'dairy[ti] OR milk[ti] OR yogurt[ti] OR yoghurt[ti] OR cheese[ti] OR "fermented"[ti]'),
    "eggs": ("food", "Eggs", 'egg[ti] OR eggs[ti] OR "dietary cholesterol"[ti]'),
    "meat": ("food", "Red, processed and white meat", "meat*[ti] OR poultry[ti] OR bacon[ti]"),
    "fish": ("food", "Fish", "fish[ti] OR seafood[ti]"),
    "foodgroups": ("food", "Several food groups together", '"food groups"[ti] OR "food group"[ti]'),
    "chocolate": ("food", "Chocolate and cocoa", "chocolate[ti] OR cocoa[ti]"),
    "coffee": ("drink", "Coffee", "coffee[ti] OR caffeine[ti]"),
    "tea": ("drink", "Tea", "tea[ti]"),
    "ssb": (
        "drink",
        "Sugary drinks, juice and sugar",
        '"sugar-sweetened"[ti] OR "sugar sweetened"[ti] OR "soft drink*"[ti] OR "fruit juice*"[ti] OR sugar*[ti] OR fructose[ti] OR sucrose[ti] OR "sweetened beverage*"[ti]',
    ),
    "sweeteners": (
        "drink",
        "Diet drinks and sweeteners",
        '"artificially sweetened"[ti] OR "artificially-sweetened"[ti] OR "non-sugar sweeteners"[ti] OR "nonnutritive sweetener*"[ti] OR "non-nutritive sweetener*"[ti] OR "low-calorie sweetener*"[ti] OR sweetener*[ti]',
    ),
    "alcohol": ("drink", "Alcohol", "(alcohol[ti] OR wine[ti] OR drinking[ti]) AND (consumption[ti] OR intake[ti] OR drinking[ti])"),
    # nutrients
    "fibre": ("nutrient", "Fibre", "fiber[ti] OR fibre[ti]"),
    "carbquality": ("nutrient", "Carbohydrate quality", '"carbohydrate quality"[ti]'),
    "sodium": (
        "nutrient",
        "Salt (sodium) and potassium",
        '(sodium[ti] OR salt[ti] OR potassium[ti]) NOT ("sodium-glucose"[ti] OR "sodium glucose"[ti] OR SGLT*[ti] OR cotransport*[ti] OR hyaluronate[ti] OR valproate[ti] OR zirconium[ti] OR bicarbonate[ti] OR "potassium binder*"[ti])',
    ),
    "satfat": (
        "nutrient",
        "Saturated, trans and unsaturated fat",
        '"saturated fat*"[ti] OR "dietary fat*"[ti] OR "trans fat*"[ti] OR "trans-fat*"[ti] OR "fatty acids"[ti] OR "linoleic acid"[ti] OR polyunsaturated[ti]',
    ),
    "omega3": ("nutrient", "Omega-3 (fish oil)", '"omega-3"[ti] OR "n-3"[ti] OR "fish oil"[ti]'),
    "protein": (
        "nutrient",
        "Protein, animal and plant",
        '"protein intake"[ti] OR "dietary protein"[ti] OR "plant protein"[ti] OR "animal protein"[ti] OR "protein sources"[ti]',
    ),
    "minerals": (
        "nutrient",
        "Magnesium, calcium, iron",
        'magnesium[ti] OR "calcium intake"[ti] OR "dietary calcium"[ti] OR "calcium supplement*"[ti] OR "heme iron"[ti] OR "haem iron"[ti]',
    ),
    "vitamins": (
        "nutrient",
        "Vitamins and supplements",
        '(vitamin*[ti] OR antioxidant*[ti] OR multivitamin*[ti] OR folate[ti] OR "folic acid"[ti] OR carotene[ti] OR supplement*[ti]) AND (mortality[ti] OR cancer[ti] OR cardiovascular[ti] OR stroke[ti] OR coronary[ti] OR diabetes[ti] OR fracture*[ti] OR dementia[ti])',
    ),
}
REVIEW_OUTCOMES = '(mortality[tiab] OR cardiovascular[tiab] OR coronary[tiab] OR stroke[tiab] OR "type 2 diabetes"[tiab] OR cancer[tiab] OR neoplasms[mh] OR hypertension[tiab] OR "heart failure"[tiab] OR "atrial fibrillation"[tiab] OR dementia[tiab] OR "cognitive decline"[tiab] OR depression[tiab] OR fracture*[tiab] OR "kidney disease"[tiab] OR obesity[tiab] OR "fatty liver"[tiab])'
REVIEW_KIND = '("meta-analysis"[pt] OR "meta-analysis"[ti] OR "umbrella review"[ti] OR "burden of proof"[ti] OR "pooled analysis"[ti] OR "pooling project"[tiab] OR "systematic review"[ti])'
REVIEW_DESIGN = (
    '(cohort*[tiab] OR prospective[tiab] OR "dose-response"[tiab] OR "umbrella review"[ti] OR "burden of proof"[ti] OR randomi*[tiab] OR "mendelian"[tiab])'
)
REVIEW_LIMITS = "english[la] AND 2005:2026[dp]"

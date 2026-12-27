"""Disease results of the food trials, picked by hand from their abstracts for the food pages' graph (dive.py checks each number
against its abstract, and stops if one isn't there word for word).

What is in: trials that gave people the food, or told them to eat more or less of it, by lot, and whose abstract gives a ratio with
its interval for a disease, a death or a new polyp. One result for each disease, from the trial's main report. What isn't: results inside
one of these trials that compare people by what they chose to eat (they're cohort results), subgroups, repeats of the same
trial, symptom scores, blocked grafts and arteries, and trials that changed something else as well (soy with selenium, say).
"""

import re

# People who already had the disease (a further heart attack, the return of a polyp or an arrhythmia), or for deaths, were already
# ill with heart disease or cancer: drawn hollow.
HAD = "had"
# The trial tested eating less of it, so a ratio under 1 means less was better.
LESS = "less"

EVOO = "Mediterranean diet with extra olive oil, against advice to eat less fat"
NUTS = "Mediterranean diet with nuts, against advice to eat less fat"
WHI = "low-fat diet with more vegetables, fruit and grains, against the usual diet"
PLACEBO = "omega-3 capsules against placebo"

# (paper, foods, what was compared, marks, [(outcome, measure, value, low, high)])
RESULTS = [
    # Cocoa extract: COSMOS
    (35294962, "chocolate", "cocoa extract against placebo", "", [("cvd", "HR", "0.90", "0.78", "1.02"), ("chd", "HR", "0.87", "0.66", "1.16"), ("stroke", "HR", "0.91", "0.70", "1.17"), ("death", "HR", "0.89", "0.77", "1.03")]),
    (40832703, "chocolate", "cocoa extract against placebo", "", [("htn", "HR", "0.96", "0.88", "1.05")]),
    (37816167, "chocolate", "cocoa extract against placebo", "", [("t2d", "HR", "1.04", "0.91", "1.20")]),
    (39964350, "chocolate", "cocoa extract against placebo", "", [("bone", "HR", "1.03", "0.95", "1.12")]),
    # Coffee
    (41206802, "coffee", "coffee every day against no coffee or caffeine, after the heart's rhythm was reset", HAD, [("af", "HR", "0.61", "0.42", "0.89")]),
    # Whole diets
    (29897866, "med oliveoil", EVOO, "", [("cvd", "HR", "0.69", "0.53", "0.91")]),
    (29897866, "med nuts", NUTS, "", [("cvd", "HR", "0.72", "0.54", "0.95")]),
    (28133855, "med", EVOO, "", [("hf", "HR", "0.68", "0.41", "1.13")]),
    (28133855, "med", NUTS, "", [("hf", "HR", "0.92", "0.56", "1.49")]),
    (24573661, "med", EVOO, "", [("t2d", "HR", "0.60", "0.43", "0.85")]),
    (24573661, "med", NUTS, "", [("t2d", "HR", "0.82", "0.61", "1.10")]),
    (25316904, "med", EVOO, "", [("mets", "HR", "1.10", "0.94", "1.30")]),
    (25316904, "med", NUTS, "", [("mets", "HR", "1.08", "0.92", "1.27")]),
    (26365989, "med", EVOO, "", [("breast", "HR", "0.32", "0.13", "0.79")]),
    (26365989, "med", NUTS, "", [("breast", "HR", "0.59", "0.26", "1.35")]),
    (24229349, "med", NUTS, "", [("depression", "HR", "0.78", "0.55", "1.10")]),
    (24787471, "oliveoil", EVOO, "", [("af", "HR", "0.62", "0.45", "0.85")]),
    (23732551, "oliveoil", EVOO + "; mild cognitive impairment, not dementia", "", [("dementia", "OR", "0.34", "0.12", "0.97")]),
    (35525255, "med", "Mediterranean diet against a low-fat diet (the most cautious of the models it gives)", HAD, [("cvd", "HR", "0.753", "0.568", "0.998")]),
    (7911176, "med", "Mediterranean-style diet rich in alpha-linolenic acid, against usual advice; heart deaths and heart attacks", HAD, [("chd", "RR", "0.27", "0.12", "0.59")]),
    (7911176, "med", "Mediterranean-style diet rich in alpha-linolenic acid, against usual advice, after a heart attack", HAD, [("death", "RR", "0.30", "0.11", "0.82")]),
    (32481487, "med", "weight-loss Mediterranean diet against standard care, in sleep apnoea", "", [("mets", "RR", "0.58", "0.34", "0.99")]),
    (38777087, "dash", "DASH diet with less salt, against little or no advice", "", [("mets", "OR", "0.29", "0.12", "0.72")]),
    (38777087, "med", "Mediterranean diet with less salt, against little or no advice", "", [("mets", "OR", "0.15", "0.06", "0.41")]),
    (31817080, "dash", "DASH diet with fewer calories, against the usual hospital diet, in schizophrenia", HAD, [("mets", "OR", "0.9", "0.43", "1.87")]),
    # Fibre, vegetables and fruit
    (10770979, "fibre", "low-fat, high-fibre diet with more fruit and vegetables, against the usual diet; new polyps, not cancer", HAD, [("crc", "RR", "1.00", "0.90", "1.12")]),
    (17855692, "veg fruit", "low-fat, high-fibre diet with more fruit and vegetables, against the usual diet; new polyps, not cancer", HAD, [("crc", "RR", "0.98", "0.88", "1.09")]),
    (10770980, "fibre wholegrain", "high-fibre wheat bran cereal against low-fibre cereal; new polyps, not cancer", HAD, [("crc", "OR", "0.88", "0.70", "1.11")]),
    (15828052, "fibre", "wheat bran biscuits against none; new tumours, mostly polyps", HAD, [("crc", "OR", "1.31", "0.87", "1.98")]),
    (17635889, "veg fruit", "diet very high in vegetables, fruit and fibre, against five-a-day advice, after breast cancer", HAD, [("breast", "HR", "0.96", "0.80", "1.14")]),
    (17635889, "veg fruit", "diet very high in vegetables, fruit and fibre, against five-a-day advice, after breast cancer", HAD, [("death", "HR", "0.91", "0.72", "1.15")]),
    (31935026, "veg", "coaching to eat more vegetables against written advice; early prostate cancer getting worse", HAD, [("prostate", "HR", "0.96", "0.75", "1.24")]),
    (19403636, "veg fruit", WHI + "; hip fractures", "", [("bone", "HR", "1.12", "0.94", "1.34")]),
    # Fish and omega-3
    (12571649, "fish", "advice to eat oily fish (or take fish oil) against none, in men with angina; heart deaths", HAD, [("chd", "HR", "1.26", "1.00", "1.58")]),
    (30415637, "omega3", PLACEBO, "", [("cvd", "HR", "0.92", "0.80", "1.06"), ("cancer", "HR", "1.03", "0.93", "1.13"), ("chd", "HR", "0.72", "0.59", "0.90"), ("stroke", "HR", "1.04", "0.83", "1.31"), ("death", "HR", "1.02", "0.90", "1.15")]),
    (33724323, "omega3", PLACEBO, "", [("af", "HR", "1.09", "0.96", "1.24")]),
    (34932079, "omega3", PLACEBO, "", [("depression", "HR", "1.13", "1.01", "1.26")]),
    (41603552, "omega3", PLACEBO, "", [("bone", "HR", "1.02", "0.92", "1.13")]),
    (31750855, "omega3", PLACEBO + "; polyps, not cancer", "", [("crc", "OR", "0.98", "0.83", "1.15")]),
    (30146932, "omega3", PLACEBO + ", in diabetes", "", [("cvd", "RR", "0.97", "0.87", "1.08"), ("death", "RR", "0.95", "0.86", "1.05")]),
    (30415628, "omega3", "icosapent ethyl (purified EPA) against a mineral oil placebo, in people with high triglycerides", "", [("cvd", "HR", "0.75", "0.68", "0.83")]),
    (33190147, "omega3", "high-dose omega-3 against corn oil", "", [("cvd", "HR", "0.99", "0.90", "1.09")]),
    (22686415, "omega3", PLACEBO + ", in diabetes or high blood sugar; cardiovascular deaths", "", [("cvd", "HR", "0.98", "0.87", "1.10")]),
    (22686415, "omega3", PLACEBO + ", in diabetes or high blood sugar", "", [("death", "HR", "0.98", "0.89", "1.07")]),
    (24638908, "omega3", PLACEBO + ", in macular degeneration", "", [("cvd", "HR", "0.95", "0.78", "1.17")]),
    (23656645, "omega3", PLACEBO + ", in people at high risk", "", [("cvd", "HR", "0.97", "0.88", "1.08")]),
    (41201837, "omega3", "fish oil against placebo, on dialysis", "", [("cvd", "HR", "0.57", "0.47", "0.70"), ("chd", "HR", "0.56", "0.40", "0.80"), ("stroke", "HR", "0.37", "0.18", "0.76")]),
    (20389249, "omega3", PLACEBO + ", in older men", "", [("cvd", "HR", "0.86", "0.57", "1.38"), ("death", "HR", "0.57", "0.29", "1.10")]),
    (18451347, "omega3", "EPA with a statin against a statin alone", "", [("stroke", "HR", "1.08", "0.95", "1.22")]),
    (35821820, "omega3", PLACEBO, "", [("cancer", "HR", "0.70", "0.44", "1.09")]),
    (38204215, "omega3", PLACEBO + ", in diabetes or high blood sugar; new cognitive impairment", "", [("dementia", "HR", "0.93", "0.86", "1.01")]),
    (22331983, "omega3", PLACEBO + ", in heart disease or stroke", "", [("cancer", "HR", "1.17", "0.87", "1.58")]),
    (30352778, "omega3", PLACEBO + ", after a lung transplant; skin cancers", "", [("othercancer", "OR", "0.34", "0.09", "1.32")]),
    (21115589, "omega3", PLACEBO, HAD, [("cvd", "HR", "1.08", "0.79", "1.47")]),
    (20929341, "omega3", "margarine with EPA and DHA against placebo margarine", HAD, [("cvd", "HR", "1.01", "0.87", "1.17")]),
    (33191772, "omega3", PLACEBO, HAD, [("cvd", "HR", "1.08", "0.82", "1.41")]),
    (38184150, "omega3", PLACEBO, HAD, [("cvd", "HR", "1.014", "0.716", "1.436")]),
    (38873793, "omega3", "icosapent ethyl (purified EPA) with a statin against a statin alone", HAD, [("cvd", "HR", "0.79", "0.62", "1.00")]),
    (27865182, "omega3", "EPA with a statin against a statin alone", HAD, [("cvd", "HR", "0.42", "0.21", "0.87")]),
    (18757090, "omega3", PLACEBO + ", in heart failure; death or a hospital stay for the heart or vessels", HAD, [("cvd", "HR", "0.92", "0.849", "0.999")]),
    (18757090, "omega3", PLACEBO + ", in heart failure", HAD, [("death", "HR", "0.91", "0.833", "0.998")]),
    (37515843, "omega3", PLACEBO + ", after a heart attack", "", [("af", "HR", "1.90", "1.16", "3.11")]),
    (23128104, "omega3", PLACEBO + ", around heart surgery", "", [("af", "OR", "0.96", "0.77", "1.20")]),
    (21078810, "omega3", PLACEBO + " (people whose rhythm goes in and out)", HAD, [("af", "HR", "1.15", "0.90", "1.46")]),
    (23265344, "omega3", PLACEBO, HAD, [("af", "HR", "1.28", "0.90", "1.83")]),
    (21844082, "omega3", PLACEBO + ", after the heart's rhythm was reset", HAD, [("af", "HR", "0.62", "0.52", "0.72")]),
    (22120130, "omega3", "fish oil against none, after the heart's rhythm was reset", HAD, [("af", "HR", "0.38", "0.27", "0.56")]),
    (30466866, "omega3", "EPA against placebo; new polyps, not cancer", HAD, [("crc", "RR", "0.98", "0.87", "1.12")]),
    # Less salt
    (17449506, "salt", "taught to eat less salt, against usual care", LESS, [("cvd", "RR", "0.75", "0.57", "0.99")]),
    (27712772, "salt", "taught to eat less salt, against usual care", LESS, [("death", "HR", "0.85", "0.66", "1.09")]),
    (10679495, "salt", "taught to eat less salt, against usual care", LESS, [("htn", "OR", "0.65", "0.25", "1.69")]),
    (16762939, "salt", "potassium-enriched salt against ordinary salt, in Taiwan veterans' homes; cardiovascular deaths", LESS, [("cvd", "HR", "0.59", "0.37", "0.95")]),
    (9515998, "salt", "taught to eat less salt or not, after stopping blood pressure tablets; high blood pressure back, tablets again, or a heart or stroke event", LESS + HAD, [("htn", "HR", "0.69", "0.59", "0.81")]),
    (35381194, "salt", "low-salt diet against usual care, in heart failure; a hospital stay or emergency visit for the heart or vessels, or death", LESS + HAD, [("cvd", "HR", "0.89", "0.63", "1.26")]),
    # Less fat, or other fat
    (16467234, "satfat", WHI, LESS, [("cvd", "HR", "0.98", "0.92", "1.05"), ("chd", "HR", "0.97", "0.90", "1.06"), ("stroke", "HR", "1.02", "0.90", "1.15")]),
    (16467233, "satfat", WHI, LESS, [("crc", "HR", "1.08", "0.90", "1.29")]),
    (16467232, "satfat", WHI, LESS, [("breast", "HR", "0.91", "0.83", "1.01")]),
    (17925539, "satfat", WHI, LESS, [("cancer", "HR", "0.95", "0.89", "1.01")]),
    (18663162, "satfat", WHI, LESS, [("t2d", "HR", "0.96", "0.90", "1.03")]),
    (26708006, "satfat", WHI, LESS, [("htn", "HR", "0.96", "0.93", "0.99")]),
    (28922784, "satfat", WHI, LESS, [("pancreas", "HR", "0.86", "0.67", "1.11")]),
    (23697610, "satfat", WHI + "; skin cancers other than melanoma", LESS, [("othercancer", "HR", "0.98", "0.92", "1.04")]),
    (22633601, "satfat", WHI + "; at the third year", LESS, [("mets", "OR", "0.83", "0.59", "1.18")]),
    (42262514, "satfat", WHI + "; deaths from dementia", LESS, [("dementia", "HR", "0.94", "0.85", "1.05")]),
    (17179478, "satfat", "low-fat diet against the usual diet, after breast cancer; its return", LESS + HAD, [("breast", "HR", "0.76", "0.60", "0.98")]),
    (23386268, "satfat", "safflower oil and margarine in place of saturated fat, against the usual diet, after a heart attack or angina", LESS + HAD, [("death", "HR", "1.62", "1.00", "2.64")]),
    (23386268, "satfat", "safflower oil and margarine in place of saturated fat, against the usual diet; deaths", LESS + HAD, [("cvd", "HR", "1.70", "1.03", "2.80"), ("chd", "HR", "1.74", "1.04", "2.92")]),
    # Soy and tea
    (23839751, "soy", "soy protein against milk protein, after the prostate was removed", HAD, [("prostate", "HR", "0.96", "0.53", "1.72")]),
    (28209333, "tea", "green tea extract against none; new polyps, not cancer", HAD, [("crc", "RR", "0.56", "0.34", "0.92")]),
    (18990744, "tea", "green tea extract against none; new polyps, not cancer", HAD, [("crc", "RR", "0.49", "0.24", "0.99")]),
]

# Major trials whose titles don't name the food, so the searches miss them.
ADDED = {"fish": ["12571649"], "omega3": ["30415628"], "salt": ["17449506", "16762939"]}

# Randomised trials that PubMed's records don't mark as such, so the searches list them with the cohorts. PREDIMED is one: its
# first report was withdrawn and printed again.
TRIALS_TOO = {"29897866", "35821820", "42262514", "31938786", "31360880", "28682183", "41651011", "38204215", "24403903"}


# Who each trial studied, read by hand from its abstract, where a program's reading went wrong too often ("aged 50 to 79 years" is
# not a length): people counted for the result shown, weeks (the average or median followed; None if the abstract doesn't say), and a
# few words on them. Places the abstract leaves out come from the trial's name (PREDIMED is Spanish, the Women's Health Initiative American).
WHO = {
    30146932: (15480, 385, "placebo · UK · with diabetes, without heart disease"),
    33724323: (25119, 276, "placebo · US"),
    10770980: (1429, 156, "after a polyp was removed"),
    26708006: (31146, 432, "US · women after the menopause without high blood pressure"),
    22331983: (2501, 260, "placebo · France · with heart disease"),
    25316904: (1919, 250, "Spain · without metabolic syndrome at the start"),
    16467233: (48835, 421, "US · women after the menopause"),
    38184150: (358, 343, "placebo · after a heart attack · 6 months of capsules"),
    30415628: (8179, 255, "double-blind · placebo"),
    35821820: (2157, 156, "double-blind · placebo · Europe · older adults"),
    23839751: (177, 104, "double-blind · placebo · US · men after prostate cancer surgery"),
    12571649: (3114, None, "UK · men with angina · followed for 3 to 9 years"),
    16762939: (1981, 134, "Taiwan · older men, by kitchen"),
    42262514: (48835, 1040, "US · women after the menopause · 8.5 years of the diet"),
    17179478: (2437, 260, "US · women after breast cancer"),
    27712772: (3126, 1248, "US · 18 to 48 months of the diet"),
    17449506: (3126, None, "US · 18 to 48 months of the diet, followed for 10 to 15 years"),
    39964350: (21442, 187, "placebo · US · older adults"),
    38204215: (11682, 322, "placebo · 40 countries · with high blood sugar"),
    35525255: (1002, 364, "Spain · with heart disease"),
    20389249: (563, 156, "placebo · Norway · older men"),
    29897866: (7447, 250, "Spain · at high risk of heart disease"),
    35381194: (806, 52, "open-label · 6 countries · with heart failure"),
    38777087: (240, 13, "with raised blood pressure"),
    21115589: (2501, 244, "double-blind · placebo · France · with heart disease"),
    23697610: (48835, 421, "US · women after the menopause"),
    32481487: (187, 26, "with sleep apnoea"),
    40832703: (8905, 177, "double-blind · placebo · US · older adults without high blood pressure"),
    10679495: (181, 364, "US · 18 months of the diet"),
    16467234: (48835, 421, "US · women after the menopause"),
    30466866: (709, 52, "double-blind · placebo · UK · with a history of polyps"),
    15828052: (398, 208, "Japan · after a tumour was removed"),
    28922784: (46200, None, "US · women after the menopause"),
    33191772: (1027, 104, "placebo · Norway · older adults after a heart attack"),
    21078810: (663, 26, "double-blind · placebo · US · with atrial fibrillation"),
    20929341: (4837, 173, "double-blind · placebo · Netherlands · after a heart attack"),
    22120130: (178, 52, "open-label · with atrial fibrillation"),
    17855692: (801, 416, "US · after a polyp was removed · 4 years of the diet"),
    41603552: (25871, 276, "placebo · US"),
    37816167: (18381, 182, "placebo · US · older adults without diabetes"),
    41201837: (1228, 182, "double-blind · placebo · Canada, Australia · on dialysis"),
    23265344: (586, 52, "double-blind · placebo · with atrial fibrillation"),
    30415637: (25871, 276, "placebo · US"),
    24787471: (6705, 244, "Spain · at high risk of heart disease"),
    23732551: (285, 338, "Spain · at high risk of heart disease"),
    19403636: (48835, 421, "US · women after the menopause"),
    30352778: (None, 52, "placebo · Australia · after a lung transplant"),
    38873793: (2506, 260, "open-label · Japan · with heart disease"),
    23128104: (1516, None, "double-blind · placebo · US, Italy, Argentina · having heart surgery"),
    37515843: (759, 104, "placebo · Norway · older adults after a heart attack"),
    22633601: (2816, 156, "US · women after the menopause"),
    33190147: (13078, None, "double-blind · 22 countries · at high risk of heart disease"),
    21844082: (199, 52, "double-blind · placebo · with atrial fibrillation"),
    27865182: (241, 52, "open-label · with acute heart disease"),
    22686415: (12536, 322, "double-blind · placebo · with high blood sugar"),
    34932079: (18353, 276, "placebo · US"),
    28133855: (7403, 250, "Spain · at high risk of heart disease"),
    31935026: (478, 104, "US · men with prostate cancer"),
    17635889: (3088, 380, "US · women after breast cancer"),
    17925539: (48835, 421, "US · women after the menopause"),
    16467232: (48835, 421, "US · women after the menopause"),
    23386268: (458, None, "single-blind · Australia · men with heart disease"),
    23656645: (None, 260, "double-blind · placebo · Italy · at high risk of heart disease"),
    24573661: (3541, 213, "Spain · at high risk of heart disease, without diabetes"),
    10770979: (2079, 208, "US · after a polyp was removed"),
    35294962: (21442, 187, "double-blind · placebo · US · older adults"),
    18990744: (136, 52, "Japan · after a polyp was removed"),
    28209333: (143, 52, "Korea · after a polyp was removed"),
    31750855: (25871, 276, "placebo · US"),
    31817080: (67, 13, "in hospital with schizophrenia and metabolic syndrome"),
    24229349: (None, 156, "Spain · at high risk of heart disease"),
    18451347: (18645, 260, "Japan · with high cholesterol, all on statins"),
    18757090: (6975, 203, "double-blind · placebo · Italy · with heart failure"),
    18663162: (48835, 421, "US · women after the menopause"),
    26365989: (4282, 250, "single-blind · Spain · women at high risk of heart disease"),
    9515998: (975, 126, "US · older adults on one blood pressure drug"),
    41206802: (200, 26, "open-label · US, Canada, Australia · with atrial fibrillation"),
    24638908: (4203, 250, "placebo · US · older adults with macular degeneration"),
    7911176: (605, 117, "single-blind · France · after a heart attack"),
}


def shown(paper, food, abstract):
    """A trial's results for a food, as the app has them: [outcome, "more" or "less", measure, value, low, high, what was compared, 1 if they had it already]."""
    out = []
    text = re.sub(r"\s+", " ", (abstract or "").replace("·", "."))
    for p, foods, what, marks, found in RESULTS:
        if str(p) != str(paper) or food not in foods.split():
            continue
        for o, m, v, lo, hi in found:
            printed = re.escape(v) + r"\D{0,45}?(9[059](\.\d)?\s?(%|percent)\D{0,30}?)?\D?" + re.escape(lo) + r"\D{1,8}" + re.escape(hi) + r"(?!\d)"
            if not re.search(r"(?<![\d.])" + printed, text):
                raise SystemExit(f"{p}: {v} ({lo} to {hi}) isn't in the abstract")
            out.append([o, "less" if LESS in marks else "more", m, v, lo, hi, what] + ([1] if HAD in marks else []))
    return out

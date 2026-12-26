"""Who took part, where, and how diet was measured, read from a paper's title and abstract."""

import re

C = [
    (n, re.compile(p))
    for n, p in [
        ("Nurses’ Health Study", r"Nurses['’`]?s?['’`]? Health Stud"),
        ("Health Professionals Follow-up Study", r"Health Professionals['’`]? Follow"),
        ("EPIC", r"\bEPIC\b|European Prospective Investigation"),
        ("UK Biobank", r"UK[- ]Biobank|United Kingdom Biobank"),
        ("Framingham", r"Framingham"),
        ("ARIC", r"\bARIC\b|Atherosclerosis Risk in Communities"),
        ("MESA", r"\bMESA\b|Multi-Ethnic Study of Atherosclerosis"),
        ("Women’s Health Initiative", r"Women['’`]?s Health Initiative|\bWHI\b"),
        ("Million Women Study", r"Million Women"),
        ("NIH-AARP", r"\bAARP\b"),
        ("Cancer Prevention Study", r"Cancer Prevention Study"),
        ("Adventist Health Study", r"Adventist"),
        ("Physicians’ Health Study", r"Physicians['’`]? Health Study"),
        ("Women’s Health Study", r"(?<!Black )Women['’`]?s Health Study"),
        ("Black Women’s Health Study", r"Black Women['’`]?s Health"),
        ("Whitehall II", r"Whitehall"),
        ("Rotterdam Study", r"Rotterdam Study"),
        ("PREDIMED", r"PREDIMED"),
        ("SUN", r"\bSUN\b|Seguimiento Universidad"),
        ("Moli-sani", r"Moli[- ]?sani"),
        ("Golestan", r"Golestan"),
        ("PURE", r"\bPURE\b"),
        ("China Kadoorie Biobank", r"Kadoorie"),
        ("Shanghai health studies", r"Shanghai (Women|Men)"),
        ("Singapore Chinese Health Study", r"Singapore Chinese"),
        ("JPHC", r"\bJPHC\b|Japan Public Health Cent"),
        ("JACC (Japan)", r"Japan Collaborative Cohort"),
        ("Takayama", r"Takayama"),
        ("Ohsaki", r"Ohsaki"),
        ("KoGES (Korea)", r"KoGES|Korean Genome"),
        ("Swedish Mammography Cohort", r"Swedish Mammography"),
        ("Cohort of Swedish Men", r"Cohort of Swedish Men"),
        ("Malmö Diet and Cancer", r"Malm[oö]"),
        ("HUNT (Norway)", r"\bHUNT\b"),
        ("Iowa Women’s Health Study", r"Iowa Women"),
        ("CARDIA", r"\bCARDIA\b|Coronary Artery Risk Development"),
        ("Jackson Heart Study", r"Jackson Heart"),
        ("REGARDS", r"\bREGARDS\b"),
        ("Multiethnic Cohort", r"Multiethnic Cohort"),
        ("Melbourne Collaborative Cohort", r"Melbourne Collaborative"),
        ("NutriNet-Santé", r"NutriNet"),
        ("E3N", r"\bE3N\b"),
        ("ELSA-Brasil", r"ELSA-Bras"),
        ("China Health and Nutrition Survey", r"China Health and Nutrition Survey"),
        ("NHANES", r"\bNHANES\b|National Health and Nutrition Examination"),
        ("Kuopio", r"Kuopio"),
        ("Danish Diet, Cancer and Health", r"Danish Diet"),
        ("Tehran Lipid and Glucose Study", r"Tehran Lipid"),
        ("Lifelines", r"\bLifelines\b"),
        ("PLCO", r"\bPLCO\b"),
        ("ATBC", r"\bATBC\b|Alpha-Tocopherol, Beta-Carotene"),
    ]
]
P = [
    (n, re.compile(p))
    for n, p in [
        ("US", r"\bU\.?S\.?A?\b(?! ?\$)|United States|\bAmericans?\b(?! (Heart|Diabetes|Cancer|College|Institute|Journal))|African[- ]American"),
        ("UK", r"\bUK\b|United Kingdom|British|\bBritain\b|\bEngland\b|Scotland|Scottish|Wales"),
        ("Canada", r"Canad"),
        ("Japan", r"Japan"),
        ("China", r"\bChina\b|Chinese|Hong Kong|Taiwan"),
        ("Korea", r"Korea"),
        ("India", r"\bIndian?s?\b(?! Ocean)"),
        ("Iran", r"\bIran|Tehran"),
        ("Spain", r"\bSpain\b|Spanish"),
        ("Italy", r"\bItal(y|ian)"),
        ("Greece", r"Greece|Greek"),
        ("France", r"\bFrance\b|\bFrench\b(?! fries)"),
        ("Germany", r"German"),
        ("Netherlands", r"Netherlands|\bDutch\b"),
        ("Denmark", r"Denmark|\bDanish\b|\bDanes\b"),
        ("Sweden", r"Swed(en|ish)"),
        ("Norway", r"Norw(ay|egian)"),
        ("Finland", r"Finland|Finnish"),
        ("Australia", r"Australia"),
        ("Brazil", r"Brazil"),
        ("Mexico", r"Mexic"),
        ("Switzerland", r"Switzerland|\bSwiss\b"),
        ("Portugal", r"Portug"),
        ("Poland", r"\bPoland\b|\bPolish\b"),
        ("Israel", r"Israel"),
        ("Singapore", r"Singapore"),
        ("Thailand", r"Thai(land)?\b"),
        ("Vietnam", r"Vietnam"),
        ("Turkey", r"\bTurk(ey|ish)\b"),
        ("Ireland", r"\bIreland\b|\bIrish\b"),
        ("New Zealand", r"New Zealand"),
        ("South Africa", r"South Africa"),
        ("Europe", r"European|\bEurope\b"),
    ]
]
ILL = [
    (
        "with type 2 diabetes",
        r"(with|in|among|of|having) (\w+ ){0,4}(type 2 diabet|type 2 diabetes|T2DM?\b|NIDDM)|\b(type 2 )?diabet(ics\b|ic (patients|men|women|subjects|adults|individuals|participants|volunteers))",
    ),
    ("with prediabetes", r"prediabet|impaired (glucose|fasting)|insulin[- ]resistan(t|ce) (adult|subject|men|women|individual|people)"),
    ("with metabolic syndrome", r"(with|having|of) (\w+ ){0,3}metabolic syndrome|metabolic syndrome (patients|subjects|participants)"),
    ("with high blood pressure", r"\bhypertensive\b|with (\w+ ){0,3}(hypertension|(high|elevated|raised) blood pressure)"),
    ("with high cholesterol", r"hyperchol|hyperlipid|dyslipid|with (\w+ ){0,3}(high|elevated|raised) (LDL|cholesterol)"),
    (
        "with heart disease",
        r"with (\w+ ){0,4}(coronary|heart disease|cardiovascular disease|myocardial|heart failure|angina)|(coronary|myocardial infarction|heart failure|cardiac) (patients|survivors)",
    ),
    ("with fatty liver", r"with (\w+ ){0,4}(fatty liver|NAFLD|MAFLD|steato)|NAFLD patients"),
    ("cancer survivors", r"cancer (survivors|patients)|(patients|women|men) with (\w+ ){0,3}cancer"),
    ("with kidney disease", r"with (\w+ ){0,4}(kidney disease|CKD)|(CKD|dialysis) patients"),
    ("with overweight or obesity", r"\b(overweight|obes(e|ity))\b"),
]
ILL = [(n, re.compile(p, re.I)) for n, p in ILL]


def people(t, a, ill=True):
    o = []
    w = re.search(r"\b(women|females?|nurses|postmenopausal)\b", t, re.I)
    m = re.search(r"\b(men|males?|physicians)\b", t, re.I)
    if w and not m:
        o.append("postmenopausal women" if re.search("postmenopausal", t, re.I) else "women")
    elif m and not w:
        o.append("men")
    if re.search(r"\b(older|elderly|oldest)\b|aged? (6[05]|7\d) ", t, re.I):
        o.append("older adults")
    elif re.search(r"\b(children|adolescents?|schoolchildren|youth)\b", t, re.I):
        o.append("children or teenagers")
    if ill:
        k = [n for n, r in ILL if r.search(t)]
        if not k:
            # in the abstract, only where it says who took part ("40 patients with ...")
            said = " ".join(
                m.group(0)
                for m in re.finditer(
                    r"\b(\d[\d,]*|[A-Z][a-z]+|in|among) (?:[\w\-]+ ){0,6}(patients|participants|subjects|men|women|adults|individuals|people|volunteers|persons|males|females)\b(?: (?:with|who|having|at|aged)[^.;:]{0,70})?",
                    a,
                )
            )
            k = [n for n, r in ILL if r.search(said)]
        if k:
            o.append(k[0])
        elif re.search(
            r"\bhealthy,? (\w+,? ){0,3}(men|women|adults|subjects|volunteers|participants|people|individuals|humans|males|females)", t + " " + a, re.I
        ):
            o = ["healthy " + (o[0] if o else "people")] + o[1:]
    return " ".join(o[:2]) if len(o) > 1 and o[1].startswith("with") else ", ".join(o[:2])


def where(t, a):
    s = t + ". " + a
    c = [n for n, r in C if r.search(s)][:2]
    p = [n for n, r in P if r.search(t)] or [n for n, r in P if r.search(a)]
    if len(p) > 3:
        p = [f"{len(p)} countries or regions named"]
    if c and p and p[0].endswith("named"):
        p = []
    return c, p


def tool(s):
    o = []
    if re.search(r"food[- ]frequency|\bFFQs?\b", s, re.I):
        o.append("food frequency questionnaire")
    if re.search(r"24[- ]?(h|hr|hour)s?[- ](dietary |diet |food )?recall|24-hour diet", s, re.I):
        o.append("24-hour recalls")
    if re.search(r"(food|diet(ary)?|weighed|[347][- ]day) (food )?(diar(y|ies)|records?)", s, re.I):
        o.append("diet records")
    if re.search(r"24[- ]?(h|hr|hour)s?[- ]urin|urinary (sodium|potassium|excretion)|(sodium|potassium) excretion|spot urin", s, re.I):
        o.append("urine samples")
    if re.search(
        r"(plasma|serum|circulating|erythrocyte|red blood cell|adipose)[^.]{0,40}(fatty acid|phospholipid|omega|n-3|EPA|DHA|linoleic|isoflavone|genistein|carotenoid|vitamin C|biomarker)",
        s,
        re.I,
    ):
        o.append("blood or tissue levels")
    return " and ".join(o[:2])


def cohort(t, a):
    s = t + ". " + a
    c, p = where(t, a)
    d = (
        "nested case-control"
        if re.search("nested case[- ]control", s, re.I)
        else (
            "case-cohort"
            if re.search("case[- ]cohort", s, re.I)
            else "pooled cohorts" if re.search(r"pool(ed|ing) (analysis|project|data|results)|consortium", t + a[:400], re.I) else "cohort"
        )
    )
    return " · ".join(x for x in [d, ", ".join(c), ", ".join(p), people(t, a, False), tool(s)] if x)


def trial(t, a):
    s = t + ". " + a
    _, p = where(t, a)
    d = "crossover" if re.search(r"cross[- ]?over", s, re.I) else "parallel groups" if re.search(r"parallel", s, re.I) else ""
    b = (
        "double-blind"
        if re.search(r"double[- ]?(blind|mask)", s, re.I)
        else "single-blind" if re.search(r"single[- ]?(blind|mask)", s, re.I) else "open-label" if re.search(r"open[- ]label|unblinded", s, re.I) else ""
    )
    pl = "placebo" if re.search(r"placebo", s, re.I) else ""
    f = (
        "food provided"
        if re.search(r"(controlled[- ]feeding|feeding (study|trial)|(meals?|foods?|diets?) (were|was) (all )?(provided|supplied|prepared))", s, re.I)
        else ""
    )
    return " · ".join(x for x in [d, b, pl, f, ", ".join(p), people(t, a)] if x)


NW = {
    "two": 2,
    "three": 3,
    "four": 4,
    "five": 5,
    "six": 6,
    "seven": 7,
    "eight": 8,
    "nine": 9,
    "ten": 10,
    "eleven": 11,
    "twelve": 12,
    "thirteen": 13,
    "fourteen": 14,
    "fifteen": 15,
    "sixteen": 16,
    "seventeen": 17,
    "eighteen": 18,
    "nineteen": 19,
    "twenty": 20,
}
N = r"(\d{1,3}|" + "|".join(NW) + r"|twenty-\w+|thirty-?\w*)"
K = r"((?:[\w\-]+ ){0,5}?)(studies|trials|articles|publications|cohorts|RCTs|reports|papers|meta-analyses)\b"


def review(t, a):
    s = t + ". " + a
    got = None
    for r in (
        r"(?<![\d,.])\b" + N + r"\s+" + K + r"[^.;]{0,90}?\b(?:were|was|are)?\s*(?:included|met|eligible|analy[sz]ed|pooled|identified)",
        r"\b(?:included|identified|including|from|involving|of|analy[sz]ed)\s+(?:a total of |data from |results from )?" + N + r"\s+" + K,
        r"(?<![\d,.])\b" + N + r"\s+" + K,
    ):
        for m in [*re.finditer(r, t, re.I), *re.finditer(r, a, re.I)]:
            w = m.group(1).lower()
            n = int(w) if w.isdigit() else NW.get(w) or (20 + NW.get(w.split("-")[1], {"one": 1}.get(w.split("-")[1], 0)) if w.startswith("twenty-") else 0)
            # Bigger counts are nearly always what the search found, not what was pooled.
            if 2 <= n <= 250 and not re.search(
                r"previous|earlier|potentially|records|screened|excluded|retrieved|abstracts|full-text|databases", m.group(0), re.I
            ):
                got = (n, m.group(3).lower().replace("rcts", "trials"))
                break
        if got:
            break
    d = (
        "umbrella review"
        if re.search("umbrella|overview of (systematic )?(reviews|meta)", t, re.I)
        else (
            "network meta-analysis"
            if re.search("network meta", s, re.I)
            else (
                "Mendelian randomisation"
                if re.search("mendelian", t, re.I)
                else "meta-analysis" if re.search(r"meta-?analy|pooled analysis|meta-regression", s, re.I) else "systematic review"
            )
        )
    )
    c = bool(re.search(r"cohort|prospective|observational|case[- ]control|epidemiologic", s, re.I))
    r_ = bool(re.search(r"randomi[sz]ed|controlled trial|\bRCTs?\b|clinical trial|intervention (stud|trial)", s, re.I))
    if re.search(r"randomi[sz]ed|controlled trials|\bRCTs?\b|clinical trials", t, re.I) and not re.search(r"cohort|observational|prospective", t, re.I):
        c = False
    if re.search(r"cohort|observational|prospective", t, re.I) and not re.search(r"randomi[sz]ed|controlled trials|clinical trials", t, re.I):
        r_ = False
    of = " of cohorts and trials" if c and r_ else " of trials" if r_ else " of observational studies" if c else ""
    return " · ".join(x for x in [d + (of if d != "Mendelian randomisation" else ""), f"{got[0]} {got[1]}" if got else ""] if x)

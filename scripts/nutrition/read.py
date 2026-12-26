"""Reads effect sizes out of abstracts: each ratio with its interval, the food and outcome it belongs to, and what was compared.

A machine reading, not a careful one: in a hand check of 100 picked at random, all 100 numbers and intervals matched the
abstract, and 88 were fully right (food, outcome and direction too). The app says so where it shows them.
"""

import math
import re

from terms import FOODS as F


def compile_ti(q):
    if not q:
        return lambda t: False
    parts = []
    i = 0
    toks = re.findall(r'"[^"]+"\[ti\]|[\w*\-]+\[ti\]|\(|\)|AND|OR|NOT', q)
    expr = []
    fns = []
    for k in toks:
        if k in "()":
            expr.append(k)
        elif k in ("AND", "OR", "NOT"):
            expr.append(k.lower())
        else:
            w = k[:-4].strip('"')
            rx = re.compile(
                r"(?<![a-z0-9])"
                + re.escape(w.lower()).replace(r"\-", "@").replace(r"\*", "[a-z\\-]*").replace(r"\ ", "@+").replace("@", r"[\s\-]")
                + r"(?![a-z0-9])"
            )
            fns.append(rx)
            expr.append(f"bool(fns[{len(fns)-1}].search(t))")
    code = compile(" ".join(expr), "q", "eval")
    return lambda t: eval(code, {"fns": fns, "t": t.lower(), "bool": bool})


IN = {f: compile_ti(v[1]) for f, v in F.items()}
EX = {f: compile_ti(v[2]) for f, v in F.items()}
# words that mean the food, used inside a sentence
W = {
    "wholegrain": r"whole[- ]?grains?|cereals?|oats?|barley|rye|brown rice",
    "refined": r"refined|white rice|rice|bread|noodles?",
    "veg": r"vegetables?|cruciferous|tomato\w*|allium|garlic|onions?|spinach|broccoli|carrots?|lycopene",
    "fruit": r"fruits?|berr\w+|blueberr\w+|citrus|apples?|bananas?|grape\w*|avocados?",
    "potato": r"potato\w*|french fries|fried food\w*",
    "nuts": r"nuts?|peanuts?|walnuts?|almonds?|pistachio\w*|hazelnuts?",
    "legumes": r"legumes?|pulses?|beans?|lentils?|chickpeas?",
    "soy": r"soy\w*|tofu|isoflavones?|natto|genistein|daidzein",
    "eggs": r"eggs?|dietary cholesterol|cholesterol intake",
    "dairy": r"dairy|milk|yogh?urts?|cheese|butter",
    "fish": r"fish|seafood|shellfish",
    "poultry": r"poultry|chicken|white meat",
    "redmeat": r"red meats?|beef|pork|meats?",
    "procmeat": r"processed (red )?meats?|bacon|sausages?|ham|nitrites?|cured",
    "ssb": r"sugar[- ]sweetened|soft drinks?|sodas?|SSBs?|sweetened beverages?|sugary|fructose|added sugars?|juices?|colas?",
    "asb": r"artificial\w*|sweeteners?|aspartame|diet (soda|drink|beverage)s?|ASBs?|sucralose",
    "coffee": r"coffee|caffeine|decaf\w*|cups?",
    "tea": r"tea|cups?",
    "alcohol": r"alcohol|drink\w*|wine|beer|ethanol|abstain\w*|liquor|spirits",
    "chocolate": r"chocolate|cocoa|candy|flavanols?",
    "oliveoil": r"olive oil",
    "butter": r"butter|margarine|oils?",
    "upf": r"ultra-?processed|UPFs?|fast[- ]foods?",
    "salt": r"sodium|salt|potassium",
    "fibre": r"fib(er|re)|psyllium|glucan",
    "satfat": r"fats?|fatty|linoleic|SFA|PUFA",
    "omega3": r"omega-3|n-3|fish oil|EPA|DHA|eicosapentaenoic|docosahexaenoic|LC-?n",
    "med": r"mediterranean|adherence|MedDiet|MDS|aMED|MED",
    "dash": r"DASH|HEI\S*|AHEI\S*|quality|score|index|adherence",
    "plant": r"vegetarians?|vegans?|plant-based|pescatarians?|PDI|hPDI|uPDI|meat",
    "lowcarb": r"carbohydrates?|ketogenic|LCD",
    "lowgi": r"gly[ca]+emic|GI|GL",
    "fasting": r"fasting|time-restricted|eating window",
}
WR = {k: re.compile(r"(?<![A-Za-z])(" + v + r")(?![A-Za-z])", re.I if k not in () else 0) for k, v in W.items()}
OUTS = [
    (
        "death",
        r"all[- ]causes?( (mortality|deaths?))?|total mortality|overall mortality|death from any cause|deaths? from all causes|mortality from all causes|total deaths?",
    ),
    ("crc", r"colorectal|colon cancer|rectal cancer|\bCRC\b|bowel cancer|colon carcinoma"),
    ("breast", r"breast cancer|breast carcinoma"),
    ("prostate", r"prostate"),
    ("lung", r"lung cancer|lung carcinoma"),
    ("stomach", r"gastric|stomach"),
    ("liver", r"hepatocellular|liver cancer|\bHCC\b|fatty liver|\bNAFLD\b|\bMAFLD\b|cirrhosis"),
    ("pancreas", r"pancrea\w+"),
    (
        "othercancer",
        r"(ovarian|endometrial|bladder|kidney|renal cell|esophageal|oesophageal|oral|head and neck|thyroid|skin|glioma|lymphoma|leuk\w+|myeloma|melanoma|biliary|gallbladder)[^.;]{0,25}(cancer|carcinoma|tumou?r|neoplasm)?",
    ),
    ("cancer", r"cancers?\b|malignan\w+"),
    ("hf", r"heart failure|\bC?HF\b"),
    ("af", r"atrial fibrillation|\bAF\b(?! and HR)"),
    ("chd", r"coronary|myocardial|isch(a)?emic heart|\bCHD\b|\bIHD\b|\bMI\b|heart attack"),
    ("stroke", r"stroke|cerebral (infarction|hemorrhage|haemorrhage)|cerebrovascular"),
    ("cvd", r"cardiovascular|\bCVD\b|heart disease|\bMACE\b"),
    ("t2d", r"diabet\w+|\bT2DM?\b"),
    ("htn", r"hypertensi(on|ve)|high blood pressure"),
    ("dementia", r"dementia|alzheimer\w*|cognitive"),
    (
        "obese",
        r"(?<!in )(?<!among )(?<!with )(?<!or )(?<!in the )(?<!and )(obesity|overweight(?! (women|men|adults|subject|partic|indiv|people|persons|patients)))|weight gain",
    ),
    ("mets", r"metabolic syndrome|\bMetS\b"),
    ("kidney", r"kidney|(?<!cardio-)(?<!cardio)renal|\bCKD\b"),
    ("bone", r"fractures?|osteopor\w+"),
    ("depression", r"depress\w+"),
    ("gout", r"gout|hyperuric\w+"),
    ("resp", r"\bCOPD\b|asthma|respiratory|lung function"),
    ("death", r"mortality|deaths?"),
]
OR = [(k, re.compile(v, re.I if not re.search(r"\\b[A-Z]", v) else re.I)) for k, v in OUTS]
CANC = {"crc", "breast", "prostate", "lung", "stomach", "pancreas", "othercancer"}
SITE = re.compile(
    r"(colorectal|colon|rectal|breast|prostate|lung|gastric|stomach|pancrea\w+|liver|ovarian|endometrial|bladder|kidney|renal cell|o?esophageal|oral|thyroid|skin|head and neck|gallbladder|biliary|digestive\w*|gastrointestinal|brain|cervical|laryngeal|nasopharyngeal)[^.;,]{0,28}$",
    re.I,
)
SMAP = {
    "colorectal": "crc",
    "colon": "crc",
    "rectal": "crc",
    "breast": "breast",
    "prostate": "prostate",
    "lung": "lung",
    "gastric": "stomach",
    "stomach": "stomach",
    "liver": "liver",
}
DX = re.compile(
    r"(cardiovascular( disease)?|\bCVD\b|heart disease|coronary( heart disease)?|\bCHD\b|\bIHD\b|isch(a)?emic heart disease|stroke|cancer|diabetes|respiratory( disease)?|cardiac|cause-specific)(-related|[- ]specific)?\s*(\w+ )?$",
    re.I,
)
NON = re.compile(r"\bnon-?(CVD|cardiovascular|cancer|HD|CHD)\b", re.I)


def mentions(t):
    t = NON.sub(lambda m: "x" * len(m.group(0)), t)
    return mentions0(t)


def mentions0(t):
    """every outcome named in t, in order: (code, start, end, death?)"""
    o = []
    for k, r in OR:
        for m in r.finditer(t):
            if k == "othercancer" and not re.search(r"cancer|carcinoma|tumou?r|lymphoma|leuk|myeloma|melanoma|glioma|neoplasm", m.group(0), re.I):
                continue
            o.append([k, m.start(), m.end(), k == "death"])
    o.sort(key=lambda x: (x[1], -x[2]))
    keep = []
    for x in o:
        if keep and x[1] < keep[-1][2]:
            continue
        keep.append(x)
    res = []
    for x in keep:
        k, s0, e0, d = x
        if k == "cancer":
            m = SITE.search(t[max(0, s0 - 45) : s0])
            if m:
                w = m.group(1).lower()
                k = SMAP.get(w) or ("pancreas" if w.startswith("pancrea") else "othercancer")
        if d and re.match(
            r"(?i)\s*(risk )?(of|from|due to|for|with)\s+(the )?([\w\-]+ ){0,4}(cancers?|carcinoma|stroke|disease|diabetes|CVD|CHD|HCC|CRC)\b", t[e0 : e0 + 70]
        ):
            continue
        if d and re.fullmatch(r"(?i)mortality|deaths?", t[s0:e0]):
            m = DX.search(t[max(0, s0 - 40) : s0])
            if m:
                w = m.group(1).lower()
                k = (
                    "cvd"
                    if "cardio" in w or w == "cvd" or w == "heart disease" or w == "cardiac"
                    else (
                        "chd"
                        if "coron" in w or w in ("chd", "ihd") or "isch" in w
                        else "stroke" if w == "stroke" else "cancer" if w == "cancer" else "t2d" if w == "diabetes" else "resp" if "resp" in w else "cause"
                    )
                )
                if res and res[-1][2] >= s0 - 4:
                    res.pop()
        res.append((k, s0, e0, d))
    return res


def last_outcome(t):
    m = mentions(t)
    return (m[-1][0], m[-1][3]) if m else None


NUM = r"((?<![\d.·])\d{0,2}[.·]\d{1,3})"
TRIP = re.compile(
    NUM
    + r"(?![\d%])(?!\s*(?:%|percent|g\b|mg\b|kg\b|years?\b|y\b))([^.0-9]{0,22}?(?:9[059](?:[.·]\d)?\s?%?\s*(?:percent)?\s*(?:confidence intervals?|confidence limits?|CIs?|C\.I\.)?[^0-9]{0,30}?|[\(\[]\s*(?:CI\s*[:=]?\s*)?))"
    + NUM
    + r"\s*(?:,|-|–|—|‑|−|to|;|and|~)\s*"
    + NUM
    + r"(?!\s*%)(?![\d])"
)
MW = re.compile(
    r"\b(a?HRs?|SHRs?|sHRs?|hazards? ratios?|RRs?|relative risks?|risk ratios?|relative rates?|a?ORs?|odds ratios?|IRRs?|rate ratios?|incidence rate ratios?)\b"
)


def meas(s):
    m = None
    for m in MW.finditer(s):
        pass
    if not m:
        return None
    w = m.group(1).lower()
    return "HR" if "hr" in w or "hazard" in w else "OR" if w in ("or", "ors", "aor", "aors") or "odds" in w else "RR"


def f(x):
    return float(("0" if x[0] in ".·" else "") + x.replace("·", "."))


SENT = re.compile(r"(?<=[a-z0-9)\]%])(?<!vs)(?<!versus)(?<!\bv)[.?!]\s+(?=[A-Z(])")
BADX = re.compile(
    r"(β|\bbeta\b|median|\bIQR\b|\bmean\b|average|\bscore (was|of)|coefficient|difference|\bAUC\b|c-statistic|SMD|WMD|\bMD\b|years? of life|life expectancy|prevalence was|incidence (rate )?(was|of)|z-score|kg|mmol|mg/)[^.;]{0,40}$",
    re.I,
)


def effects(ab):
    """Every ratio with an interval in an abstract, with the words round it."""
    ab = re.sub(r"\s+", " ", ab)
    out = []
    dflt = meas(ab)
    cut = 0
    pieces = []
    for m in SENT.finditer(ab):
        pieces.append((cut, m.end()))
        cut = m.end()
    pieces.append((cut, len(ab)))
    for s0, s1 in pieces:
        s = ab[s0:s1]
        last = 0
        for m in TRIP.finditer(s):
            v, lo, hi = m.group(1), m.group(3), m.group(4)
            a, b, c = f(v), f(lo), f(hi)
            if not (0 < b <= a <= c and 0.03 < a < 30 and c < 60 and b < c):
                continue
            dec = max(len(re.split("[.·]", z)[1]) for z in (v, lo, hi))
            eps = 0.6 * 10**-dec
            # a ratio's interval is even on the log scale, within rounding
            off = abs(math.log(a) - (math.log(b) + math.log(c)) / 2)
            tol = 0.14 * (math.log(c) - math.log(b)) + eps * (1 / a + 0.5 / b + 0.5 / c)
            if off > tol:
                continue
            pre = s[: m.start()]
            if BADX.search(pre[-60:]) and not MW.search(pre[-28:]):
                continue
            if not MW.search(s) and not MW.search(ab[max(0, s0 - 260) : s0]):
                continue
            out.append(
                dict(
                    v=v,
                    lo=lo,
                    hi=hi,
                    m=meas(s[: m.end()]) or dflt or "RR",
                    sent=s.strip(),
                    pre=pre,
                    gap=s[last : m.start()],
                    post=s[m.end() : m.end() + 60],
                    pos=s0 + m.start(),
                    after=s[m.end() : m.end() + 90],
                )
            )
            last = m.end()
    return out


PERX = re.compile(
    r"\bper[- ](?!day|days|week|wk|month|mo\b|d\b|year|annum|100[ ,]?000|100000|10[ ,]?000|1[ ,]?000|1000|capita|cent|person|protocol|occasion|se\b|night|meal|sitting)|\beach (additional|\d|one|1|serving|cup|increment|standard|SD|unit|drink|extra)|increment (of|in)|\d[- ]?\w* increment|for every|\bevery (additional|\d|one|extra)|continuous|(\d+|one)[- ](SD|unit|g|point|cup|serving)\S* (increase|increment|higher)|increase (of|by) \d|for an increase",
    re.I,
)


def contrast(s):
    if PERX.search(s):
        return "per"
    if re.search(
        r"highest|quartile|quintile|tertile|extreme|top (third|fifth|quarter)|\bQ[2345]\b|\bT3\b|decile|high(er)? (vs|versus|compared)|high vs", s, re.I
    ):
        return "hl"
    return "cat"


SZ = re.compile(
    r"(\d{1,3}(?:[, \u2009]\d{3})+|\d{2,7})\s+(?:[a-z\-]+ ){0,5}?(participants|adults|women|men|people|subjects|patients|individuals|volunteers|persons|nurses|respondents|physicians|adolescents|children|residents)\b",
    re.I,
)


def size(t):
    v = [int(re.sub(r"\D", "", m.group(1))) for m in SZ.finditer(t)]
    v = [x for x in v if x < 20_000_000 and not 1900 <= x <= 2030]
    return max(v) if v else None


YR = re.compile(
    r"(\d+(?:\.\d+)?)[ -]?(?:years?|y|yr)\b[^.]{0,25}?(?:follow|of follow)|follow[- ]?up[^.;]{0,45}?(\d+(?:\.\d+)?)[ -]?(?:years?|y|yr)\b|followed[^.;]{0,30}?(\d+(?:\.\d+)?)[ -]?(?:years?|y|yr)\b",
    re.I,
)


def years(t):
    m = YR.search(t)
    if not m:
        return None
    v = float(next(g for g in m.groups() if g))
    return v if v <= 60 else None


DU = re.compile(r"(\d+|four|six|eight|twelve|three|two|one|five|ten)[- ]?(wk|weeks?|months?|mo|years?|y)\b", re.I)
WN = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "eight": 8, "ten": 10, "twelve": 12}


def weeks(t):
    """How long a trial's diet lasted: the length stated most plainly (12-week, for 6 months); the longest if several."""
    a = []
    b = []
    for m in DU.finditer(t):
        n = m.group(1).lower()
        n = WN.get(n) or (int(n) if n.isdigit() else 0)
        u = m.group(2).lower()
        before = t[max(0, m.start() - 22) : m.start()]
        aft = t[m.end() : m.end() + 22]
        if re.search(r"(age|aged|old|within|previous|past|last|every|\d ?[-–±] ?$|±|\()", before[-14:] + "|" + aft[:9], re.I):
            continue
        w = n if u[0] == "w" else n * 4.35 if u[0] == "m" else n * 52
        if not 0 < w <= 780:
            continue
        plain = re.search(r"\b(for|over|during|lasting|after|of|at)( an?| the)?( \w+)? $", before, re.I) or re.match(
            r"\s*(intervention|trial|dietary|diet|treatment|period|feeding|random|study|supplement|double|crossover|parallel|follow|isocal|weight|consum)",
            aft,
            re.I,
        )
        (a if plain or "-" in m.group(0) else b).append(w)
    v = a or b
    return round(max(v)) if v else None


PM = re.compile(r"processed (red )?meats?", re.I)
AS = re.compile(r"(artificial\w*|non-?sugar|low-calorie)[- ]sweetened \w+", re.I)
NP = re.compile(r"(un|non-?)processed (red )?meats?", re.I)
VO = re.compile(r"vegetable (oils?|fats?|protein)", re.I)
FO = re.compile(r"fish oils?", re.I)
HARDX = re.compile(
    r"\b(magnesium|calcium|iron|zinc|selenium|flavon\w+|HOMA\S*|vitamin [A-E]\w*|carotene|genotype\w*|polymorphism|polygenic|genetic risk|biomarker|metabolite|protein intake)\b",
    re.I,
)
SM = re.compile(r"soy ?-?milk|almond milk|human milk|breast ?-?milk", re.I)


def blank(rx, t):
    return rx.sub(lambda m: "_" * len(m.group(0)), t)


REV = re.compile(
    r"\b(low|lower|lowest|inadequate|insufficient|poor|poorer|less|infrequent|abstain\w*|abstinence|non-?drink\w*|non-?consumers?|reduced|decreas\w+ in)\b[^.;:()]{0,40}\b(intakes?|consumption|adherence|scores?|tertile|quartile|quintile|diet quality|consumers|abstainers|drinkers|users)?\b[^.;:]{0,70}\b(associated with|linked to|had|have|were|was|exhibited|showed|increased|higher)\b[^.;]{0,60}\b(high|higher|increased|greater|elevated|more likely|excess)\b",
    re.I,
)


def lastfood(food, t):
    if food == "redmeat":
        t = NP.sub(lambda m: "red meat".ljust(len(m.group(0)), "_"), t)
        t = blank(PM, t)
    if food == "procmeat":
        t = blank(NP, t)
    if food == "ssb":
        t = blank(AS, t)
    if food == "veg":
        t = blank(VO, t)
    if food == "fish":
        t = blank(FO, t)
    if food == "dairy":
        t = blank(SM, t)
    e = -1
    for m in WR[food].finditer(t):
        e = m.end()
    return e


RIVAL = {"med": (), "dash": ("med",), "plant": (), "fibre": ("wholegrain",), "upf": ()}
FOODS = [f for f in F if f not in ("med", "dash", "plant", "lowcarb", "lowgi", "fasting", "satfat", "upf", "omega3", "fibre", "salt")]
OTHERX = re.compile(
    r"\b(smok\w+|tobacco|cigarettes?|physical(ly)? (in)?activ\w+|exercise|BMI|body mass index|obes\w+|marr\w+|education\w*|age|sleep\w*|vitamin \w+|waist|HOMA\S*|insulin resistance|flavon\w+|magnesium|calcium|iron|SES|genotype\w*|genetic)\b",
    re.I,
)


def mine(food, e, title_ok, single):
    pre = e["pre"]
    own = lastfood(food, pre)
    if own < 0:
        # the food comes after the number, or only in the title
        if any(lastfood(g, pre) >= 0 for g in FOODS if g != food):
            return False
        aft = lastfood(food, e["post"]) >= 0
        if not (aft or single):
            return False
        own = 0 if aft else -1
    riv = max([lastfood(g, pre) for g in FOODS if g != food and not (food in ("med", "dash", "plant", "lowcarb", "lowgi", "upf", "satfat", "fibre"))] or [-1])
    if riv > own:
        return False
    if food in ("wholegrain", "refined", "veg", "fruit", "legumes", "nuts", "potato") and re.search(r"\bfib(er|re)\b", pre[max(own, 0) :], re.I):
        return False
    if food in ("med", "dash", "plant", "lowgi", "lowcarb") and re.search(r"ultra-?processed|\bUPFs?\b", pre[max(own, 0) :], re.I):
        return False
    tail = pre[max(own, 0) :] if own >= 0 else pre
    if HARDX.search(tail) and not (food in ("tea", "chocolate", "soy") and re.search("flavon", tail, re.I)):
        return False
    if food in ("med", "dash", "plant") and re.search(
        r"inflammatory|\bE?-?DII\b|animal[- ]based|animal protein|unhealth\w+|\buPDI\b|Fish and Meat|Western", tail if own >= 0 else pre, re.I
    ):
        return False
    q = re.match(r"[\)\]]*\s*(?:[;,][^)\]]{0,40}[\)\]])?\s*(?:for|in|with)\s+(?:the )?((?:[\w\-]+ ){0,2}[\w\-]+)", e["after"])
    if q:
        z = q.group(1)
        if any(lastfood(g, z) >= 0 for g in FOODS if g != food) and lastfood(food, z) < 0:
            return False
    if OTHERX.search(tail) and not re.search(r"adjust|control|independent|among|stratif|in (never|current|men|women)|never[- ]smok|non-?smok", tail, re.I):
        return False
    return True


JOINT = re.compile(
    r"\bjoint|\bcombin(ed|ation) (high|low|use|effect|of)|in combination|smok(ers|ing) (drinking|and)|treatment effect|effect of (spironolactone|treatment)|\bplus\b|interact|receptor status|calcification|\bCAC\b|per-protocol|both (high|low)|\bpostprandial|substitut|replac(ing|ement|ed)|instead of|(tertile|quartile|quintile) \d of (PA|physical)|unhealthful|unhealthy plant|\bn?uPDI\b|less healthful|nitrite|nitrate|suicide|sitting|heart rate|resting|mediat(ion|ed)|genotype|lactase|carriers?\b|minimally[- ](or unprocessed|processed)|unprocessed food|rehospitali|osmolar|never[- ]drinkers? and former|reduced (alcohol )?consumption|light (exposure|intensity)|precancer|abstinence|quit(ting|ters)? |cessation|low adherence|not adher|\bCID\b|hyperuric|\bHU\b|symptom|toxicity|diarrh|recurren|nonadheren|(?<=[a-z] )survivors? (with|had)",
    re.I,
)
LOWG = re.compile(
    r"\b(lowest|lower|bottom|least|first) (two |2 |three )?(tertile|quartile|quintile|third|quarter|fifth|decile)s?[^.;:]{0,60}\b(sodium|intake|adherence|consumption|score)?[^.;:]{0,30}$|\b(low|poor) adherence[^.;:]{0,40}$|\blow (intake|consumption)[^.;:]{0,40}$|\blowest two\b|lower low versus|non-?drinkers? [^.;:]{0,30}(compared|versus|vs)|(fish eaters|vegetarians|vegans)[^.;]{0,40}(compared|versus|vs)[^.;]{0,12}meat",
    re.I,
)
FAMS = {
    "cvd": {"cvd", "chd", "stroke", "hf", "af", "death"},
    "cancer": {"crc", "breast", "prostate", "lung", "stomach", "liver", "pancreas", "othercancer", "cancer"},
}


def outok(title, o):
    T = set(m[0] for m in mentions(title))
    if o in T:
        return True
    if o == "death":
        return bool(re.search(r"mortal|death|surviv|longev|life|health|disease", title, re.I))
    if not T:
        return bool(re.search(r"mortal|death|health|disease|chronic|cardio|cause|risk of (major|non)", title, re.I)) and not re.search(
            r"tooth|urate|uric|gout|psoria|arthrit|asthma|fatty liver|stone", title, re.I
        )
    for fam in FAMS.values():
        if o in fam and T & fam:
            return True
    return bool(re.search(r"mortal|cause|chronic|major|outcomes|health|multiple", title, re.I)) and o in (
        "cvd",
        "cancer",
        "chd",
        "stroke",
        "t2d",
        "resp",
        "crc",
        "breast",
    )


def read(r, food):
    """An abstract's effect sizes that belong to a food, each with its outcome and contrast."""
    es = effects(r["a"] or "")
    t_food = IN[food](r["t"])
    single = sum(IN[g](r["t"]) for g in F) == 1
    groups = []
    for e in es:
        if groups and groups[-1][-1]["sent"] is e["sent"] or (groups and groups[-1][-1]["sent"] == e["sent"] and not mentions(e["gap"]) and len(e["gap"]) < 70):
            groups[-1].append(e)
        else:
            groups.append([e])
    fixed = []
    for g in groups:
        run = [g[0]]
        for e in g[1:]:
            if e["sent"] == run[-1]["sent"] and not mentions(e["gap"]):
                run.append(e)
            else:
                fixed.append(run)
                run = [e]
        fixed.append(run)
    tl = mentions(r["t"])
    tdist = list(dict.fromkeys(m[0] for m in tl))
    for g in fixed:
        if len(g) > 1 and not re.search("respectively", g[0]["sent"], re.I):
            diff = sum(
                bool(
                    re.search(
                        r"\bfor (?!those|the (high|top|low|mid|sec|thi|fou)|quint|quart|tert|trend|\d|[<>≥≤]|each|categor|occasional|moderate|light|heavy|low|medium|high|men|women|intakes?|consum|drink|less|more|once|daily)[a-z]|\b(and|or) (?!the (highest|third|fourth|second))[A-Za-z]{4,}[^0-9]{3,}",
                        e["gap"],
                    )
                )
                for e in g[1:]
            )
            if diff * 2 >= len(g) - 1:
                for e in g[1:]:
                    e["mid"] = True
            else:
                for e in g[:-1]:
                    e["mid"] = True
                g[-1]["top"] = True
        ms = mentions(g[0]["pre"])
        after = mentions(g[-1]["sent"][len(g[-1]["pre"]) :][:140])
        if len(g) > 1 and re.search("respectively", g[0]["sent"], re.I):
            lst = ms[-len(g) :]
            codes = [m[0] for m in lst]
            ok = len(lst) == len(g) and len(set(codes)) == len(g) and len(ms) == len(g)
            for q, e in enumerate(g):
                e["out"] = codes[q] if ok else (ms[-1][0] if len(set(m[0] for m in ms)) == 1 else (tdist[0] if len(tdist) == 1 and not ms else None))
                e["resp"] = True
        else:
            for e in g:
                e["out"] = ms[-1][0] if ms else (tdist[0] if len(tdist) == 1 else (after[0][0] if after else None))
    for e in es:
        pm_ = re.match(
            r"[\)\]]*\s*(?:[;,][^)\]]{0,40}[\)\]])?\s*for\s+(?!trend|each|every|the highest|men|women|both|those|\d)(.{3,60})",
            (
                e["sent"][len(e["pre"]) :][len(re.match(r".*?" + re.escape(e["hi"]), e["sent"][len(e["pre"]) :]).group(0)) :]
                if re.match(r".*?" + re.escape(e["hi"]), e["sent"][len(e["pre"]) :])
                else ""
            ),
        )
        if pm_:
            m2 = mentions(pm_.group(1))
            if m2 and not e.get("resp"):
                e["out"] = m2[0][0]
        e["food"] = mine(food, e, t_food, single)
        e["con"] = contrast(e["pre"][-170:] + " " + re.split(r"[.;]", e["post"])[0])
        e["con"] = "hl" if e.get("top") and e["con"] != "per" else e["con"]
        if REV.search(e["pre"][-230:]) and not re.search(
            r"(vs\.?|versus|compared (with|to)|than|relative to)( the| those| people| men| women| participants| subjects)?( in| with| at| who)?( the)? (low|less|<|no\b|non)",
            e["pre"][-230:] + e["post"],
            re.I,
        ):
            e["con"] = (
                "rev"
                if not re.search(
                    r"\bhigh(er|est)? (self-?reported |daily |total |habitual )?(\w+ ){0,3}(intakes?|consumption|adherence)|Q[45] v|top\b|highest (vs|versus|compared|quart|quint|tert)",
                    e["pre"][-170:],
                    re.I,
                )
                else e["con"]
            )
        gap = e["pre"][-120:]
        e["snip"] = (gap[gap.find(" ") + 1 :] if len(e["pre"]) > 120 else gap).strip()
    return r, [e for e in es if e["food"]]


NOTP = re.compile(
    r"\b(calves|calf|cattle|cows?|heifers?|herds?|sows?|piglets?|mice|mouse|rats?|broilers?|hens?|dogs?|cats?|horses?|goats?|sheep|lambs?|workers?|plantation|farmers?|occupational|slaughterhouse|infants?|newborns?|neonat\w+|preterm|birth ?weight|fetal|pregnan\w+|gestational|offspring|toddlers?|preschool\w*|osimertinib|atorvastatin|lupus)\b",
    re.I,
)


OTHER_CAUSE = re.compile(
    r"\brs\d{4,}|\bGCS\b|coma scale|predictor|glyc[a]?emic status|smok|\bBMI\b|polymorphism|genotype|\ballele|comorbid|\bold(er)? age\b|\btotal fat\b", re.I
)
AMOUNT = re.compile(
    r"intake|consum|high(est|er)|low(est|er)|quartile|quintile|tertile|decile|categor|\bper\b|serving|\bcups?\b|drink|\beat(s|ers|ing)?\b|adher|score|\bdiet|increment|increase of|daily|a day|/d(ay)?\b|week|\bnever\b|non-?(users|consumers)|moderate|heavy|abstain|excretion",
    re.I,
)


def best(r, food, cap=5):
    """The ones to keep: one a kind of contrast for each outcome, without joint exposures, subgroups and reversed contrasts."""
    r, es = read(r, food)
    out = []
    seen = set()
    for e in es:
        if e.get("mid") or not e["out"] or not outok(r["t"], e["out"]):
            continue
        near = e["pre"][-260:] + " " + e["post"][:60] + " " + e["after"][:60]
        # The sentence is about something else measured in the same study (a clinical score, say): neither the food nor an amount in it.
        about = e["pre"] + " " + e["post"]
        if OTHER_CAUSE.search(about) and not IN[food](about) and not AMOUNT.search(about):
            continue
        if JOINT.search(near) or re.search(r"\bjoint|combined (effect|assoc)|interaction (of|between)|substitut|postprandial|lactation", r["t"], re.I):
            continue
        if food in ("redmeat", "procmeat", "poultry") and re.search(r"vegetarian|vegan|fish[- ]eaters?|fib(re|er)|flexitarian|low meat", near, re.I):
            continue
        if (
            e["con"] != "rev"
            and LOWG.search(e["pre"][-170:])
            and not re.search(r"highest|top\b|high(er)? ", e["pre"][-170:], re.I)
            and not re.search(r"(compared|versus|vs\.?|than|relative|reference|to)[^.;]{0,60}$", e["pre"][-60:], re.I)
        ):
            e["con"] = "rev"
        if re.search(r"\bper[- ]?(1[- ])?SD\b|HR ?(1|per)[- ]?SD|per teaspoon|each teaspoon|SD increment", near, re.I) and e["con"] != "rev":
            e["con"] = "per"
        k = (e["out"], e["con"] == "per")
        if k in seen:
            continue
        seen.add(k)
        out.append(e)
    return r, out[:cap]

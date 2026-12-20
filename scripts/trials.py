"""
Clinical trials' results for the Health tab, from ClinicalTrials.gov: every
interventional study with posted results, standardised into one shape, and
the effects (odds ratios and the rest) each trial's results give.

Where it comes from: the ClinicalTrials.gov API (U.S. National Library of
Medicine), https://clinicaltrials.gov/data-api/api. Its data is public; NLM
asks to be credited and to say when it was retrieved.

What it writes (into <public>/health/trials/):
  index.json           the condition areas, the counts, when it was retrieved
  <area>.json          each area's trials and their effects (see the README's
                       Health section for the fields)

  python3 scripts/trials.py <cache dir for downloads> public

Every effect says where it came from: "reported" (the trial's own statistical
analysis, as posted) or "counted" (worked out here from how many people in
each group had the outcome). Every trial says whether it was randomised. All
of it is trial evidence (🧪); observational studies are kept elsewhere.
"""
import collections, json, math, os, re, sys, time, urllib.parse, urllib.request

CACHE, PUBLIC = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)

FIELDS = ",".join(
    [
        "NCTId",
        "BriefTitle",
        "Acronym",
        "OverallStatus",
        "StartDate",
        "CompletionDate",
        "ResultsFirstPostDate",
        "LeadSponsorName",
        "LeadSponsorClass",
        "Condition",
        "ConditionMeshTerm",
        "ConditionBrowseLeaf",
        "ConditionBrowseBranch",
        "Phase",
        "DesignAllocation",
        "DesignPrimaryPurpose",
        "DesignMasking",
        "EnrollmentCount",
        "ArmGroup",
        "Intervention",
        "InterventionBrowseLeaf",
        "InterventionBrowseBranch",
        "OutcomeMeasure",
        "EventGroup",
    ]
)
QUERY = "AREA[HasResults]true AND AREA[StudyType]INTERVENTIONAL"


def get(url):
    for attempt in range(8):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "health-tab-build/1.0", "Accept": "application/json"})
            with urllib.request.urlopen(req, timeout=300) as f:
                return f.read()
        except Exception as e:
            print("retrying", e, flush=True)
            time.sleep(5 * (attempt + 1))
    raise SystemExit(f"couldn't download {url[:120]}")


def download():
    """Every page of results, kept in the cache (page_0000.json, ...), and the date they were fetched."""
    token, n = None, 0
    while True:
        path = f"{CACHE}/page_{n:04d}.json"
        if os.path.exists(path):
            page = json.load(open(path))
        else:
            q = {"filter.advanced": QUERY, "fields": FIELDS, "pageSize": 500, "format": "json"}
            if n == 0:
                q["countTotal"] = "true"
            if token:
                q["pageToken"] = token
            body = get("https://clinicaltrials.gov/api/v2/studies?" + urllib.parse.urlencode(q))
            page = json.loads(body)
            open(path, "wb").write(body)
            if n == 0:
                open(f"{CACHE}/retrieved.txt", "w").write(time.strftime("%Y-%m-%d"))
        if n == 0 and page.get("totalCount"):
            print("trials with results", page["totalCount"], flush=True)
        n += 1
        if n % 20 == 0:
            print("pages", n, flush=True)
        token = page.get("nextPageToken")
        if not token:
            return n


EXTRA = "NCTId,DesignInterventionModel,ConditionAncestorTerm,InterventionMeshTerm,InterventionAncestorTerm"


def download_extra():
    """The same trials' design model (crossover or not) and the MeSH terms for their conditions' ancestors and their interventions (extra_0000.json, ...)."""
    token, n = None, 0
    while True:
        path = f"{CACHE}/extra_{n:04d}.json"
        if os.path.exists(path):
            page = json.load(open(path))
        else:
            q = {"filter.advanced": QUERY, "fields": EXTRA, "pageSize": 1000, "format": "json"}
            if token:
                q["pageToken"] = token
            body = get("https://clinicaltrials.gov/api/v2/studies?" + urllib.parse.urlencode(q))
            page = json.loads(body)
            open(path, "wb").write(body)
        n += 1
        token = page.get("nextPageToken")
        if not token:
            return n


# --- The conditions ------------------------------------------------------------------------------------
# The leading causes of ill health and death (the Global Burden of Disease study's causes, the ten biggest in
# the United States first), and a few more that many trials study. Each is found by its MeSH terms (the
# National Library of Medicine's subject headings, which ClinicalTrials.gov gives every trial's conditions,
# and their broader terms): (id, name, group, MeSH pattern, pattern to leave out).
CONDITIONS = [
    ("heart", "Coronary heart disease", "Heart & circulation", r"coronary disease|coronary artery disease|myocardial ischemia|myocardial infarction|angina pectoris|acute coronary syndrome", None),
    ("stroke", "Stroke", "Heart & circulation", r"\bstroke|brain infarction|cerebral infarction|brain ischemia|intracranial hemorrhage|cerebral hemorrhage|subarachnoid hemorrhage", None),
    ("diabetes", "Diabetes", "Diabetes, kidneys & hormones", r"diabetes mellitus", None),
    ("lung-cancer", "Lung cancer", "Cancer", r"lung neoplasms|non-small-cell lung|small cell lung", None),
    ("copd", "COPD", "Lungs & breathing", r"pulmonary disease, chronic obstructive|emphysema|bronchitis, chronic", None),
    ("breast-cancer", "Breast cancer", "Cancer", r"breast neoplasms", None),
    ("depression", "Depression", "Mental health", r"depressive disorder|\bdepression\b", None),
    ("dementia", "Alzheimer's and dementia", "Brain & nerves", r"alzheimer disease|dementia", None),
    ("ckd", "Chronic kidney disease", "Diabetes, kidneys & hormones", r"renal insufficiency, chronic|kidney failure, chronic|diabetic nephropath", None),
    ("back-pain", "Low back pain", "Bones, joints & muscles", r"low back pain|\bback pain", None),
    ("heart-failure", "Heart failure", "Heart & circulation", r"heart failure", None),
    ("hypertension", "High blood pressure", "Heart & circulation", r"\bhypertension\b", r"hypertension, pulmonary|ocular hypertension|intracranial hypertension|portal|pregnancy-induced|pre-eclampsia"),
    ("afib", "Atrial fibrillation", "Heart & circulation", r"atrial fibrillation|atrial flutter", None),
    ("cholesterol", "High cholesterol", "Heart & circulation", r"hyperlipidemia|hypercholesterolemia|dyslipidemia|hypertriglyceridemia", None),
    ("pad", "Peripheral artery disease", "Heart & circulation", r"peripheral arterial disease|peripheral vascular disease|intermittent claudication", None),
    ("aortic-aneurysm", "Aortic aneurysm", "Heart & circulation", r"aortic aneurysm", None),
    ("cardiomyopathy", "Cardiomyopathy and myocarditis", "Heart & circulation", r"cardiomyopath|myocarditis", None),
    ("valve", "Heart valve disease", "Heart & circulation", r"heart valve disease|aortic valve stenosis|mitral valve", None),
    ("vte", "Blood clots (DVT and PE)", "Heart & circulation", r"venous thromboembolism|venous thrombosis|pulmonary embolism", None),
    ("pulm-hypertension", "Pulmonary hypertension", "Heart & circulation", r"hypertension, pulmonary", None),
    ("colorectal-cancer", "Colorectal cancer", "Cancer", r"colorectal neoplasms|colonic neoplasms|rectal neoplasms", None),
    ("prostate-cancer", "Prostate cancer", "Cancer", r"prostatic neoplasms", None),
    ("pancreatic-cancer", "Pancreatic cancer", "Cancer", r"pancreatic neoplasms", None),
    ("stomach-cancer", "Stomach cancer", "Cancer", r"stomach neoplasms", None),
    ("liver-cancer", "Liver cancer", "Cancer", r"liver neoplasms|carcinoma, hepatocellular", None),
    ("esophageal-cancer", "Oesophageal cancer", "Cancer", r"esophageal neoplasms", None),
    ("leukemia", "Leukaemia", "Cancer", r"leukemia", None),
    ("lymphoma", "Lymphoma", "Cancer", r"lymphoma|hodgkin disease", None),
    ("myeloma", "Multiple myeloma", "Cancer", r"multiple myeloma", None),
    ("ovarian-cancer", "Ovarian cancer", "Cancer", r"ovarian neoplasms", None),
    ("cervical-cancer", "Cervical cancer", "Cancer", r"uterine cervical neoplasms", None),
    ("uterine-cancer", "Uterine cancer", "Cancer", r"endometrial neoplasms|uterine neoplasms", r"cervical"),
    ("bladder-cancer", "Bladder cancer", "Cancer", r"urinary bladder neoplasms", None),
    ("kidney-cancer", "Kidney cancer", "Cancer", r"kidney neoplasms|carcinoma, renal cell", None),
    ("brain-cancer", "Brain cancer", "Cancer", r"brain neoplasms|glioma|glioblastoma", None),
    ("melanoma", "Melanoma", "Cancer", r"melanoma", None),
    ("skin-cancer", "Other skin cancer", "Cancer", r"skin neoplasms|carcinoma, basal cell", r"melanoma"),
    ("thyroid-cancer", "Thyroid cancer", "Cancer", r"thyroid neoplasms", None),
    ("head-neck-cancer", "Head and neck cancer", "Cancer", r"head and neck neoplasms|squamous cell carcinoma of head and neck|mouth neoplasms|laryngeal neoplasms|pharyngeal neoplasms", None),
    ("asthma", "Asthma", "Lungs & breathing", r"\basthma", None),
    ("ild", "Pulmonary fibrosis", "Lungs & breathing", r"lung diseases, interstitial|pulmonary fibrosis", None),
    ("cystic-fibrosis", "Cystic fibrosis", "Lungs & breathing", r"cystic fibrosis", None),
    ("sleep-apnea", "Sleep apnoea", "Lungs & breathing", r"sleep apnea", None),
    ("obesity", "Obesity", "Diabetes, kidneys & hormones", r"\bobesity|overweight", None),
    ("thyroid", "Thyroid disease", "Diabetes, kidneys & hormones", r"hypothyroidism|hyperthyroidism|graves disease", None),
    ("gout", "Gout", "Bones, joints & muscles", r"\bgout|hyperuricemia", None),
    ("parkinsons", "Parkinson's disease", "Brain & nerves", r"parkinson disease", None),
    ("epilepsy", "Epilepsy", "Brain & nerves", r"epilepsy|seizures", None),
    ("ms", "Multiple sclerosis", "Brain & nerves", r"multiple sclerosis", None),
    ("migraine", "Migraine and headache", "Brain & nerves", r"migraine|headache disorders|tension-type headache", None),
    ("als", "Motor neuron disease (ALS)", "Brain & nerves", r"amyotrophic lateral sclerosis|motor neuron disease", None),
    ("nerve-pain", "Nerve pain", "Brain & nerves", r"neuralgia|diabetic neuropath|peripheral nervous system disease", None),
    ("anxiety", "Anxiety", "Mental health", r"anxiety disorders|\banxiety\b|panic disorder", None),
    ("ptsd", "PTSD", "Mental health", r"stress disorders, post-traumatic", None),
    ("ocd", "Obsessive-compulsive disorder", "Mental health", r"obsessive-compulsive disorder", None),
    ("bipolar", "Bipolar disorder", "Mental health", r"bipolar disorder", None),
    ("schizophrenia", "Schizophrenia", "Mental health", r"schizophrenia|psychotic disorders", None),
    ("eating", "Eating disorders", "Mental health", r"feeding and eating disorders|anorexia nervosa|bulimia|binge-eating", None),
    ("autism", "Autism", "Mental health", r"autism spectrum disorder|autistic disorder", None),
    ("adhd", "ADHD", "Mental health", r"attention deficit disorder with hyperactivity", None),
    ("insomnia", "Insomnia", "Mental health", r"sleep initiation and maintenance disorders", None),
    ("suicide", "Self-harm and suicide", "Mental health", r"suicid|self-injurious behavior", None),
    ("alcohol", "Alcohol use disorder", "Addiction", r"alcoholism|alcohol drinking|alcohol-related disorders", None),
    ("opioid", "Opioid use disorder", "Addiction", r"opioid-related disorders", None),
    ("tobacco", "Smoking", "Addiction", r"tobacco use disorder|\bsmoking|tobacco use cessation|nicotine", None),
    ("drug-use", "Other drug use disorders", "Addiction", r"cocaine-related|amphetamine-related|marijuana abuse|substance-related disorders", r"opioid-related|alcohol"),
    ("osteoarthritis", "Osteoarthritis", "Bones, joints & muscles", r"osteoarthritis", None),
    ("rheumatoid", "Rheumatoid arthritis", "Bones, joints & muscles", r"arthritis, rheumatoid", None),
    ("neck-pain", "Neck pain", "Bones, joints & muscles", r"neck pain", None),
    ("osteoporosis", "Osteoporosis and fractures", "Bones, joints & muscles", r"osteoporosis|hip fractures|fractures, bone", None),
    ("lupus", "Lupus", "Bones, joints & muscles", r"lupus erythematosus, systemic", None),
    ("spondyloarthritis", "Ankylosing spondylitis and psoriatic arthritis", "Bones, joints & muscles", r"spondylitis, ankylosing|arthritis, psoriatic|spondylarthritis", None),
    ("fibromyalgia", "Fibromyalgia", "Bones, joints & muscles", r"fibromyalgia", None),
    ("cirrhosis", "Cirrhosis and fatty liver", "Gut & liver", r"liver cirrhosis|fatty liver|liver diseases, alcoholic", None),
    ("ibd", "Crohn's and ulcerative colitis", "Gut & liver", r"inflammatory bowel disease|crohn disease|colitis, ulcerative", None),
    ("ibs", "Irritable bowel syndrome", "Gut & liver", r"irritable bowel syndrome", None),
    ("ulcer-reflux", "Ulcers and reflux", "Gut & liver", r"peptic ulcer|gastroesophageal reflux|gastritis|helicobacter infection", None),
    ("pancreatitis", "Pancreatitis", "Gut & liver", r"pancreatitis", None),
    ("gallstones", "Gallstones", "Gut & liver", r"gallstone|cholelithiasis|cholecystitis", None),
    ("hiv", "HIV/AIDS", "Infections", r"hiv infections|acquired immunodeficiency syndrome", None),
    ("tb", "Tuberculosis", "Infections", r"tuberculosis", None),
    ("malaria", "Malaria", "Infections", r"malaria", None),
    ("pneumonia", "Pneumonia and chest infections", "Infections", r"pneumonia|bronchiolitis|respiratory syncytial virus infection", None),
    ("covid", "COVID-19", "Infections", r"covid-19|sars-cov-2", None),
    ("influenza", "Influenza", "Infections", r"influenza, human", None),
    ("hep-b", "Hepatitis B", "Infections", r"hepatitis b", None),
    ("hep-c", "Hepatitis C", "Infections", r"hepatitis c", None),
    ("diarrhea", "Diarrhoeal diseases", "Infections", r"diarrhea|rotavirus infection|cholera|clostridium infection|clostridioides", None),
    ("sepsis", "Sepsis", "Infections", r"\bsepsis|septic shock|bacteremia", None),
    ("uti", "Urinary tract infections", "Infections", r"urinary tract infection", None),
    ("sti", "Sexually transmitted infections", "Infections", r"sexually transmitted disease|gonorrhea|chlamydia infection|syphilis|herpes genitalis|papillomavirus infection", None),
    ("meningitis", "Meningitis", "Infections", r"meningitis", None),
    ("skin-infections", "Skin infections", "Infections", r"skin diseases, infectious|cellulitis|impetigo|onychomycosis|tinea", None),
    ("tropical", "Tropical diseases", "Infections", r"dengue|leishmaniasis|schistosomiasis|helminthiasis|chagas disease|filariasis", None),
    ("preterm", "Preterm birth", "Pregnancy & newborns", r"premature birth|infant, premature|obstetric labor, premature", None),
    ("preeclampsia", "Pre-eclampsia", "Pregnancy & newborns", r"pre-eclampsia|hypertension, pregnancy-induced", None),
    ("pph", "Bleeding after birth", "Pregnancy & newborns", r"postpartum hemorrhage", None),
    ("gestational-diabetes", "Diabetes in pregnancy", "Pregnancy & newborns", r"diabetes, gestational", None),
    ("infertility", "Infertility", "Pregnancy & newborns", r"infertility", None),
    ("eczema", "Eczema", "Skin", r"dermatitis, atopic|\beczema", None),
    ("psoriasis", "Psoriasis", "Skin", r"psoriasis", None),
    ("acne", "Acne", "Skin", r"acne vulgaris", None),
    ("urticaria", "Hives", "Skin", r"urticaria", None),
    ("glaucoma", "Glaucoma", "Eyes & ears", r"glaucoma|ocular hypertension", None),
    ("amd", "Macular degeneration", "Eyes & ears", r"macular degeneration", None),
    ("cataract", "Cataract", "Eyes & ears", r"cataract", None),
    ("diabetic-eye", "Diabetic eye disease", "Eyes & ears", r"diabetic retinopathy|macular edema", None),
    ("hearing-loss", "Hearing loss", "Eyes & ears", r"hearing loss", None),
    ("sickle-cell", "Sickle cell disease", "Blood", r"anemia, sickle cell", None),
    ("thalassemia", "Thalassaemia", "Blood", r"thalassemia", None),
    ("iron-anemia", "Iron-deficiency anaemia", "Blood", r"anemia, iron-deficiency", None),
    ("hemophilia", "Haemophilia", "Blood", r"hemophilia", None),
    ("bph", "Enlarged prostate", "Bladder & prostate", r"prostatic hyperplasia|lower urinary tract symptoms", None),
    ("bladder", "Overactive bladder and incontinence", "Bladder & prostate", r"urinary bladder, overactive|urinary incontinence", None),
    ("kidney-stones", "Kidney stones", "Bladder & prostate", r"kidney calculi|urolithiasis", None),
    ("erectile", "Erectile dysfunction", "Bladder & prostate", r"erectile dysfunction", None),
    ("dental", "Tooth decay and gum disease", "Other", r"dental caries|periodontal disease|periodontitis", None),
    ("post-op-pain", "Pain after surgery", "Other", r"pain, postoperative", None),
    ("injuries", "Injuries", "Other", r"wounds and injuries|brain injuries, traumatic|craniocerebral trauma", r"fractures, bone|hip fractures"),
    ("endometriosis", "Endometriosis", "Other", r"endometriosis", None),
    ("pcos", "Polycystic ovary syndrome", "Other", r"polycystic ovary syndrome", None),
]
MATCH = [(cid, re.compile(pat), re.compile(no) if no else None) for cid, _, _, pat, no in CONDITIONS]


def conditions_of(terms):
    """The condition ids a trial's MeSH terms (and their broader terms) match."""
    text = " | ".join(t.lower() for t in terms)
    return [cid for cid, yes, no in MATCH if yes.search(text) and not (no and no.search(text) and not yes.search(no.sub("", text)))]


# --- Groups: which is the treatment, which the comparison -----------------------------------------------
CONTROL_TYPES = {"PLACEBO_COMPARATOR": "placebo", "SHAM_COMPARATOR": "placebo", "NO_INTERVENTION": "none", "ACTIVE_COMPARATOR": "active"}
PLACEBO_RE = re.compile(r"\b(placebo|sham|vehicle|dummy)\b")
NONE_RE = re.compile(r"\b(usual care|standard (of )?care|standard treatment|no (treatment|intervention)|wait ?list|observation|control group|best supportive care)\b")
TOTAL_RE = re.compile(r"^(total|overall|all (participants|subjects|patients|groups|arms|randomized))\b")


def cut(s, n):
    """At most n characters, ending "…" if it was longer."""
    s = (s or "").strip()
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()


def arm_for(title, arms):
    t = norm(title)
    for a in arms:
        if norm(a.get("label")) == t:
            return a
    for a in arms:
        l = norm(a.get("label"))
        if len(l) > 3 and len(t) > 3 and (l in t or t in l):
            return a
    return None


def role(title, arms):
    """placebo, none (no treatment or usual care), active (an active comparator), or None (a treatment being tested); and its arm."""
    a = arm_for(title, arms)
    typ = (a or {}).get("type")
    if typ in CONTROL_TYPES:
        return CONTROL_TYPES[typ], a
    if typ == "EXPERIMENTAL":
        return None, a
    t = norm(title)
    if PLACEBO_RE.search(t) and not re.search(r"\bplus\b|\+|\band\b|\bwith\b", (title or "").lower()):
        return "placebo", a
    if NONE_RE.search(t):
        return "none", a
    return None, a


def comparisons(groups, arms):
    """[(treatment id, comparison id, comparator)]: each group against the one placebo or no-treatment group; or the one
    tested treatment against the one active comparator; or, two groups with nothing to tell them apart, as listed ("unclear")."""
    roles = {}
    for g in groups:
        if not TOTAL_RE.match(norm(g.get("title"))):
            roles[g["id"]] = role(g.get("title"), arms)[0]
    ids = list(roles)
    inactive = [i for i in ids if roles[i] in ("placebo", "none")]
    if len(inactive) == 1:
        c = inactive[0]
        return [(i, c, roles[c]) for i in ids if i != c]
    if len(ids) == 2:
        active = [i for i in ids if roles[i] == "active"]
        if len(active) == 1:
            c = active[0]
            return [(next(i for i in ids if i != c), c, "active")]
        return [(ids[1], ids[0], "unclear")]
    return []


# --- Names: what each group was given ------------------------------------------------------------------
FILLER = re.compile(r"\b(tablets?|capsules?|injection|injectable|oral|solution|suspension|extended[- ]release|er|xr|sr|ir|dose|doses|low|high|daily|once|twice|weekly|film[- ]coated|for|iv|intravenous|subcutaneous|sc|hydrochloride|hcl|sodium|potassium|arm|group|cohort|treatment|therapy|regimen|mg|mcg)\b")


CODE = re.compile(r"^\s*([a-z]{1,6})[- ]?(\d{3,}[a-z0-9]*(?:-\d+)?)\b", re.I)
DOSE = re.compile(r"\b\d+(\.\d+)?\s*(mg|mcg|µg|μg|ug|g|ml|iu|units?|%|mmol|meq|mg/kg|mg/m2|mg/m²|puffs?|doses?|times|x)\b.*$")
GENERIC = {"intervention", "experimental", "active", "drug", "study drug", "investigational product", "treatment", "active treatment", "optional continuation phase", "part", "period", "stage", "phase", "open label", "double blind", "randomized", "arm", "group", "cohort"}


def clean(name):
    s = re.sub(r"^(drug|biological|device|procedure|behavioral|dietary supplement|radiation|genetic|combination product|diagnostic test|other):\s*", "", name or "", flags=re.I)
    code = CODE.match(s)
    if code and not re.match(r"^(vitamin|omega|type|step|day|week|phase|part|arm|group|cohort|stage|period|level|grade)$", code.group(1), re.I):
        return f"{code.group(1).upper()}-{code.group(2).upper()}"
    s = re.sub(r"\(.*?\)|\[.*?\]", " ", s.lower())
    s = DOSE.sub(" ", s)
    s = re.sub(r"\s\d+(\.\d+)?\s*$", " ", s)
    s = FILLER.sub(" ", s)
    s = re.sub(r"\s+", " ", s).strip(" -,/:;+&")
    return "" if s in GENERIC or len(s) <= 2 else s


def given(arm, mesh):
    """What a group was given: its arm's interventions (by their MeSH names where they have them), leaving out placebos."""
    names = []
    for n in (arm or {}).get("interventionNames", []):
        if PLACEBO_RE.search(n.lower()):
            continue
        low = n.lower()
        c = clean(n)
        # Its MeSH name where it has one: the name in the MeSH term, or the MeSH term in the name ("tiotropium" is "tiotropium bromide").
        m = next((t for t in mesh if t.lower() in low), None) or (next((t for t in mesh if len(c) > 3 and c in t.lower()), None) if c else None)
        c = m.lower() if m else c
        if c and c not in names:
            names.append(c)
    return " + ".join(sorted(names)[:3])


# --- Outcomes: people who had something, in each group ---------------------------------------------------
PEOPLE = r"(participants|subjects|patients|people|persons|women|men|children|infants|babies|individuals|volunteers)"
COUNT_UNIT = re.compile(rf"^(number of )?{PEOPLE}$")
PCT_UNIT = re.compile(rf"^(percentage|percent|%) of {PEOPLE}$")
PROP_UNIT = re.compile(rf"^proportion of {PEOPLE}$")


def counted(om):
    """{group id: (people with it, people counted)} for an outcome that counts people who had something (one number a group), else None.
    Not survival-curve estimates (Kaplan-Meier percentages): those aren't people counted."""
    pt, unit = om.get("paramType"), (om.get("unitOfMeasure") or "").strip().lower()
    if re.search(r"kaplan|life[- ]table|cumulative incidence|estimated (percentage|proportion|rate)|event rate", (om.get("title") or "").lower()):
        return None
    if pt == "COUNT_OF_PARTICIPANTS" or (pt == "NUMBER" and COUNT_UNIT.match(unit)):
        scale = "count"
    elif pt == "NUMBER" and PCT_UNIT.match(unit):
        scale = "pct"
    elif pt == "NUMBER" and PROP_UNIT.match(unit):
        scale = "prop"
    else:
        return None
    classes = om.get("classes") or []
    if len(classes) != 1 or len(classes[0].get("categories") or []) != 1:
        return None
    denoms = classes[0].get("denoms") or om.get("denoms") or []
    den = {}
    for d in denoms:
        if len(denoms) == 1 or re.fullmatch(PEOPLE, (d.get("units") or "").lower()):
            den = {c["groupId"]: int(c["value"]) for c in d.get("counts", []) if str(c.get("value", "")).isdigit()}
            break
    out = {}
    for m in classes[0]["categories"][0].get("measurements") or []:
        n = den.get(m.get("groupId"))
        try:
            v = float(m.get("value"))
        except (TypeError, ValueError):
            continue
        if not n:
            continue
        if scale == "count":
            if v != int(v):
                continue
            e = int(v)
        elif scale == "pct":
            e = round(v * n / 100)
            if abs(e - v * n / 100) > 0.06 * max(1, e):
                continue
        else:
            if v > 1:
                continue
            e = round(v * n)
        if 0 <= e <= n:
            out[m["groupId"]] = (e, n)
    return out or None


def kind_of(title):
    """What an outcome is about: death, harm (side effects), benefit (getting better), or event (something that happened)."""
    t = (title or "").lower()
    # Death alone (a combined outcome, "death, heart attack or stroke", is an event).
    if re.search(r"\b(death|deaths|died|mortality|all-cause|survival|alive)\b", t) and not re.search(r"composite|\bor\b|,|myocardial|stroke|hospitali|infarct|\bmi\b|events?\b|progression|relapse|recurren|disease-free|event-free|progression-free", t):
        return "death"
    if re.search(r"adverse event|side effect|toxicit|discontinu|withdr", t):
        return "harm"
    if re.search(r"respon|remission|cure|clearance|success|heal|resolution|abstinen|\bquit|eradicat|seroconver|undetectable|achiev|\bgoal|target|normali|recover|improv|free of|free from", t):
        return "benefit"
    return "event"


RATIO = [("OR", r"odds ratio"), ("HR", r"hazard ratio"), ("IRR", r"rate ratio"), ("RR", r"risk ratio|relative risk")]


def ratio_of(param):
    t = (param or "").lower()
    return next((m for m, pat in RATIO if re.search(pat, t)), None)


def num(v):
    try:
        x = float(str(v).replace(",", ""))
        return x if math.isfinite(x) else None
    except (TypeError, ValueError):
        return None


# --- One trial, standardised ------------------------------------------------------------------------------
def year(d):
    return int(d[:4]) if d and d[:4].isdigit() else 0


def trial(s, extra):
    ps, rs = s["protocolSection"], s.get("resultsSection", {})
    ident, status, design = ps["identificationModule"], ps.get("statusModule", {}), ps.get("designModule", {})
    info = design.get("designInfo", {})
    nct = ident["nctId"]
    ex = extra.get(nct, {})
    cond_mesh = [m["term"] for m in s.get("derivedSection", {}).get("conditionBrowseModule", {}).get("meshes", [])]
    terms = cond_mesh + ex.get("ancestors", [])
    raw = ps.get("conditionsModule", {}).get("conditions", [])
    areas = conditions_of(terms) if terms else conditions_of(raw)
    arms = ps.get("armsInterventionsModule", {}).get("armGroups", [])
    iv_mesh = ex.get("ivMesh", [])
    alloc = info.get("allocation")
    names, effects = [], []

    def name_index(title):
        t = cut(title, 80)
        if t not in names:
            names.append(t)
        return names.index(t)

    def what(title):
        """What the group was given: its arm's interventions; else the group's name; else, for a trial of one MeSH-named treatment, that."""
        return given(arm_for(title, arms), iv_mesh) or clean(title) or (iv_mesh[0].lower() if len(iv_mesh) == 1 else "")

    for om in rs.get("outcomeMeasuresModule", {}).get("outcomeMeasures", []):
        typ = {"PRIMARY": "p", "SECONDARY": "s"}.get(om.get("type"))
        if not typ:
            continue
        groups = om.get("groups", [])
        title = (om.get("title") or "").strip()
        base = {"o": cut(title, 160), "k": typ, "c": kind_of(title), "tf": cut(om.get("timeFrame"), 80)}
        byid = {g["id"]: g for g in groups}
        pairs = comparisons(groups, arms)
        counts = counted(om)
        if counts:
            for a, b, cmp in pairs:
                if a in counts and b in counts:
                    effects.append({**base, "g": [name_index(byid[a].get("title")), name_index(byid[b].get("title"))], "dr": what(byid[a].get("title")), "cmp": cmp, "n": [*counts[a], *counts[b]]})
        for an in om.get("analyses", []):
            m = ratio_of(an.get("paramType"))
            v, lo, hi = num(an.get("paramValue")), num(an.get("ciLowerLimit")), num(an.get("ciUpperLimit"))
            ids = an.get("groupIds") or []
            if not m or v is None or v <= 0 or len(ids) != 2 or any(i not in byid for i in ids):
                continue
            pair = next(((a, b, cmp) for a, b, cmp in pairs if {a, b} == set(ids)), (ids[1], ids[0], "unclear"))
            e = {**base, "g": [name_index(byid[pair[0]].get("title")), name_index(byid[pair[1]].get("title"))], "dr": what(byid[pair[0]].get("title")), "cmp": pair[2], "m": m, "v": v}
            if lo is not None and hi is not None and 0 < lo <= v <= hi:
                e["ci"] = [lo, hi, num(an.get("ciPctValue")) or 95]
            if an.get("pValue"):
                e["p"] = str(an["pValue"])[:12]
            effects.append(e)
    # Serious side effects and deaths, from the adverse events every trial reports.
    egs = rs.get("adverseEventsModule", {}).get("eventGroups", [])
    byid = {g["id"]: g for g in egs}
    for a, b, cmp in comparisons(egs, arms):
        A, B = byid[a], byid[b]
        for key, title, kind in (("serious", "Serious adverse events", "sae"), ("deaths", "Deaths (all causes)", "death")):
            na, ra, nb, rb = A.get(f"{key}NumAffected"), A.get(f"{key}NumAtRisk"), B.get(f"{key}NumAffected"), B.get(f"{key}NumAtRisk")
            if None not in (na, ra, nb, rb) and ra > 0 and rb > 0 and na <= ra and nb <= rb:
                effects.append({"o": title, "k": kind, "c": "harm" if kind == "sae" else "death", "g": [name_index(A.get("title")), name_index(B.get("title"))], "dr": what(A.get("title")), "cmp": cmp, "n": [na, ra, nb, rb]})
    phases = design.get("phases") or []
    return {
        "id": nct,
        "t": cut(ident.get("briefTitle"), 200),
        **({"ac": ident["acronym"][:30]} if ident.get("acronym") else {}),
        "ph": "/".join(p.replace("PHASE", "") for p in phases if p.startswith("PHASE")) or ("early 1" if "EARLY_PHASE1" in phases else ""),
        "r": {"RANDOMIZED": 1, "NON_RANDOMIZED": 0}.get(alloc, -1),
        "x": 1 if ex.get("model") == "CROSSOVER" else 0,
        "mk": {"NONE": 0, "SINGLE": 1, "DOUBLE": 2, "TRIPLE": 3, "QUADRUPLE": 4}.get(info.get("maskingInfo", {}).get("masking"), -1),
        "pp": (info.get("primaryPurpose") or "").lower(),
        "n": design.get("enrollmentInfo", {}).get("count") or 0,
        "y": year(status.get("startDateStruct", {}).get("date")),
        "sp": (ps.get("sponsorCollaboratorsModule", {}).get("leadSponsor", {}).get("name") or "")[:80],
        "sc": (ps.get("sponsorCollaboratorsModule", {}).get("leadSponsor", {}).get("class") or "").lower(),
        "cd": raw[:4],
        "iv": iv_mesh[:6],
        "gn": names,
        "e": effects,
    }, areas


def load_extra():
    out = {}
    for f in sorted(os.listdir(CACHE)):
        if f.startswith("extra_"):
            for s in json.load(open(f"{CACHE}/{f}")).get("studies", []):
                ps, d = s["protocolSection"], s.get("derivedSection", {})
                out[ps["identificationModule"]["nctId"]] = {
                    "model": ps.get("designModule", {}).get("designInfo", {}).get("interventionModel"),
                    "ancestors": [a["term"] for a in d.get("conditionBrowseModule", {}).get("ancestors", [])],
                    "ivMesh": [m["term"] for m in d.get("interventionBrowseModule", {}).get("meshes", [])],
                }
    return out


def build():
    extra = load_extra()
    by_area = collections.defaultdict(list)
    total = randomised = with_effects = n_effects = unmatched = 0
    for f in sorted(os.listdir(CACHE)):
        if not f.startswith("page_"):
            continue
        for s in json.load(open(f"{CACHE}/{f}"))["studies"]:
            t, areas = trial(s, extra)
            total += 1
            randomised += t["r"] == 1
            with_effects += bool(t["e"])
            n_effects += len(t["e"])
            if not areas:
                unmatched += 1
            for a in areas:
                by_area[a].append(t)
    out = f"{PUBLIC}/health/trials"
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        os.remove(f"{out}/{f}")
    retrieved = open(f"{CACHE}/retrieved.txt").read().strip()
    areas = []
    for cid, name, group, _, _ in CONDITIONS:
        ts = sorted(by_area.get(cid, []), key=lambda t: (-t["r"], -t["n"]))
        json.dump({"id": cid, "name": name, "retrieved": retrieved, "trials": ts}, open(f"{out}/{cid}.json", "w"), separators=(",", ":"))
        areas.append({"id": cid, "name": name, "group": group, "trials": len(ts), "randomised": sum(t["r"] == 1 for t in ts), "effects": sum(len(t["e"]) for t in ts)})
    json.dump(
        {"source": "ClinicalTrials.gov", "retrieved": retrieved, "trials": total, "randomised": randomised, "withEffects": with_effects, "effects": n_effects, "inAreas": total - unmatched, "areas": areas},
        open(f"{out}/index.json", "w"),
        separators=(",", ":"),
    )
    print("trials", total, "randomised", randomised, "with effects", with_effects, "effects", n_effects, "in no area", unmatched, flush=True)


if __name__ == "__main__":
    pages = download()
    print("downloaded pages", pages, flush=True)
    print("extra pages", download_extra(), flush=True)
    build()

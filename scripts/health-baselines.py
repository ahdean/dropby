"""
The average person's yearly risks, for the Health tab's hero (src/lib/health/risk.ts): how many people of each age and sex
in the United States die of each leading cause in a year, and how many are found to have each common cancer.

Where it comes from:
  - deaths: CDC WONDER, Underlying Cause of Death 1999-2020 (National Center for Health Statistics), year 2019 (the last
    before COVID-19 changed them), by ten-year age group and sex, all causes and the leading causes on the ICD-10
    "113 selected causes" list. WONDER's data use terms: statistical reporting and analysis only, no attempt to identify
    anyone; small counts are suppressed (fewer than 10 deaths), and taken here as none.
  - cancers: U.S. Cancer Statistics (CDC and the National Cancer Institute), new cancers in 2017-2021, by five-year age
    group and sex, all races (the public ASCII files).
  - places: each state's age-adjusted death rates by cause (NCHS "Leading Causes of Death: United States", DataCDC
    bi63-dtpu, 2015-2017, the latest it has) and new-cancer rates by site and sex (U.S. Cancer Statistics, 2017-2021), as
    ratios to the whole country's;
  - air: each state's yearly average of fine particles (PM2.5) where its people live, 2019 (CDC's Environmental Public
    Health Tracking Network, EPA's Downscaler model by county, weighted by county population from the Census Bureau);
  - burden of disease: WHO Global Health Estimates 2023 (summary tables, September 2026), the United States in 2019:
    disability-adjusted life years (DALYs) and years lived with disability (YLDs) by cause, age group and sex, for every
    cause on WHO's list (built mostly from the Global Burden of Disease study). WHO's estimates are for non-commercial use,
    with credit to WHO.

  - burden by state (public/health/states.json): each state's deaths by cause against the country's, 2019 (NCHS "Stats of
    the States": age-adjusted death rates by state for 16 causes, and infant mortality; the country's rate is the states'
    average weighted by population, Census Bureau 2019), its cancer deaths by site and sex (U.S. Cancer Statistics, the
    latest five years), and how many of its adults have eight long-term conditions (CDC's Behavioral Risk Factor
    Surveillance System, 2019, by age group, age-standardised to the country's adults). CDC WONDER's web service gives
    national data only, so the states come from these instead.

What it writes: <public>/health/baseline.json (rates per 100,000 people a year, by age group and sex),
<public>/health/burden.json (thousands of DALYs and YLDs a year, and thousands of people, by cause, age group and sex) and
<public>/health/states.json (each state's ratios to the country: deaths by cause, cancer deaths by site and sex, and
long-term conditions).

  python3 scripts/health-baselines.py <cache dir> public
"""
import csv, html, json, os, re, subprocess, sys, time, urllib.request, zipfile

CACHE, PUBLIC = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)

# --- Deaths (CDC WONDER) ---------------------------------------------------------------------------------
WONDER = "https://wonder.cdc.gov/controller/datarequest/D76"
PARAMS = {
    "B_1": "D76.V4", "B_2": "D76.V5", "B_3": "D76.V7", "B_4": "*None*", "B_5": "*None*",
    "M_1": "D76.M1", "M_2": "D76.M2", "M_3": "D76.M3",
    "F_D76.V1": "2019", "F_D76.V10": "*All*", "F_D76.V2": "*All*", "F_D76.V27": "*All*", "F_D76.V9": "*All*",
    "I_D76.V1": "*All* (All Dates)", "I_D76.V10": "*All* (The United States)", "I_D76.V2": "*All* (All Causes of Death)", "I_D76.V27": "*All* (The United States)", "I_D76.V9": "*All* (The United States)",
    "O_V10_fmode": "freg", "O_V1_fmode": "freg", "O_V27_fmode": "freg", "O_V2_fmode": "freg", "O_V9_fmode": "freg",
    "O_aar": "aar_none", "O_aar_pop": "0000", "O_age": "D76.V5", "O_javascript": "on", "O_location": "D76.V9", "O_precision": "1", "O_rate_per": "100000",
    "O_show_totals": "false", "O_timeout": "300", "O_title": "", "O_ucd": "D76.V4", "O_urban": "D76.V19",
    "VM_D76.M6_D76.V10": "", "VM_D76.M6_D76.V17": "*All*", "VM_D76.M6_D76.V1_S": "*All*", "VM_D76.M6_D76.V7": "*All*", "VM_D76.M6_D76.V8": "*All*",
    "V_D76.V1": "", "V_D76.V10": "", "V_D76.V11": "*All*", "V_D76.V12": "*All*", "V_D76.V17": "*All*", "V_D76.V19": "*All*", "V_D76.V2": "", "V_D76.V20": "*All*", "V_D76.V21": "*All*",
    "V_D76.V22": "*All*", "V_D76.V23": "*All*", "V_D76.V24": "*All*", "V_D76.V25": "*All*", "V_D76.V27": "", "V_D76.V4": "*All*", "V_D76.V5": "*All*", "V_D76.V51": "*All*",
    "V_D76.V52": "*All*", "V_D76.V6": "00", "V_D76.V7": "*All*", "V_D76.V8": "*All*", "V_D76.V9": "",
    "action-Send": "Send", "finder-stage-D76.V1": "codeset", "finder-stage-D76.V10": "codeset", "finder-stage-D76.V2": "codeset", "finder-stage-D76.V27": "codeset",
    "finder-stage-D76.V9": "codeset", "stage": "request",
}
# The causes, as the 113-cause list names them (a leading "#" marks the ones ranked as leading causes).
CAUSES = {
    "ihd": "Ischemic heart diseases (I20-I25)",
    "stroke": "Cerebrovascular diseases (I60-I69)",
    "copd": "Chronic lower respiratory diseases (J40-J47)",
    "diabetes": "Diabetes mellitus (E10-E14)",
    "alzheimer": "Alzheimer disease (G30)",
    "kidney": "Nephritis, nephrotic syndrome and nephrosis (N00-N07,N17-N19,N25-N27)",
    "liver": "Chronic liver disease and cirrhosis (K70,K73-K74)",
    "accidents": "Accidents (unintentional injuries) (V01-X59,Y85-Y86)",
    "suicide": "Intentional self-harm (suicide) (*U03,X60-X84,Y87.0)",
}
DEATH_BANDS = ["< 1 year", "1-4 years", "5-14 years", "15-24 years", "25-34 years", "35-44 years", "45-54 years", "55-64 years", "65-74 years", "75-84 years", "85+ years"]
DEATH_AGES = [[0, 1], [1, 5], [5, 15], [15, 25], [25, 35], [35, 45], [45, 55], [55, 65], [65, 75], [75, 85], [85, 100]]


def wonder(path, by_cause):
    """One WONDER request (by cause, age and sex; or by age and sex for all causes), kept in the cache. Its firewall turns
    away unknown programs, so it goes through curl."""
    if not os.path.exists(path):
        p = dict(PARAMS)
        if not by_cause:
            p.update({"B_1": "D76.V5", "B_2": "D76.V7", "B_3": "*None*"})
        xml = "<request-parameters>" + "".join(f"<parameter><name>{k}</name><value>{v}</value></parameter>" for k, v in p.items()) + "</request-parameters>"
        open(f"{path}.req", "w").write(xml)
        for attempt in range(5):
            r = subprocess.run(["curl", "-s", "-m", "300", "-X", "POST", WONDER, "--data-urlencode", f"request_xml@{path}.req", "--data", "accept_datause_restrictions=true", "-o", path, "-w", "%{http_code}"], capture_output=True, text=True)
            if r.stdout == "200":
                break
            print("retrying WONDER", r.stdout, flush=True)
            time.sleep(10 * (attempt + 1))
        else:
            raise SystemExit("couldn't get CDC WONDER's data")
    rows = []
    for r in re.findall(r"<r>(.*?)</r>", open(path).read(), re.S):
        rows.append([html.unescape(c) for c in re.findall(r'<c (?:l|v|c)="([^"]*)"', r)])
    return rows


def num(s):
    try:
        return float(s.replace(",", ""))
    except (AttributeError, ValueError):
        return None


def death_rates():
    out = {}
    # By cause: rows are [cause, age, sex, deaths, population, rate], the cause and age left out when they repeat.
    cause = age = None
    table = {}
    for row in wonder(f"{CACHE}/wonder_causes.xml", True):
        if len(row) == 6:
            cause, age = row[0].lstrip("#"), row[1]
        elif len(row) == 5:
            age = row[0]
        row = row[-4:]
        table[(cause, age, row[0])] = (num(row[1]), num(row[2]))
    for cid, name in CAUSES.items():
        out[cid] = {sex[0]: [round(1e5 * (table.get((name, b, sex), (0, 1))[0] or 0) / (table.get((name, b, sex), (0, 1))[1] or 1), 3) for b in DEATH_BANDS] for sex in ("Female", "Male")}
    age = None
    allc = {}
    for row in wonder(f"{CACHE}/wonder_all.xml", False):
        if len(row) == 5:
            age = row[0]
        row = row[-4:]
        allc[(age, row[0])] = (num(row[1]), num(row[2]))
    out["all"] = {sex[0]: [round(1e5 * allc[(b, sex)][0] / allc[(b, sex)][1], 3) for b in DEATH_BANDS] for sex in ("Female", "Male")}
    return out


# --- New cancers (U.S. Cancer Statistics) -------------------------------------------------------------------
USCS = "https://www.cdc.gov/cancer/uscs/USCS-1999-2021-ASCII.zip"
SITES = {
    "all-cancer": "All Cancer Sites Combined",
    "breast": "Female Breast",
    "lung": "Lung and Bronchus",
    "colorectal": "Colon and Rectum",
    "prostate": "Prostate",
    "pancreas": "Pancreas",
    "melanoma": "Melanomas of the Skin",
    "ovary": "Ovary",
}
CANCER_BANDS = ["<1", "1-4", "5-9", "10-14", "15-19", "20-24", "25-29", "30-34", "35-39", "40-44", "45-49", "50-54", "55-59", "60-64", "65-69", "70-74", "75-79", "80-84", "85+"]
CANCER_AGES = [[0, 1], [1, 5]] + [[a, a + 5] for a in range(5, 85, 5)] + [[85, 100]]


def cancer_rates():
    path = f"{CACHE}/uscs.zip"
    if not os.path.exists(path):
        req = urllib.request.Request(USCS, headers={"User-Agent": "health-tab-build/1.0"})
        open(path, "wb").write(urllib.request.urlopen(req, timeout=600).read())
    with zipfile.ZipFile(path) as z, z.open("BYAGE.TXT") as f:
        rows = csv.DictReader((line.decode("latin-1") for line in f), delimiter="|")
        keep = {}
        for r in rows:
            if r["RACE"] == "All Races" and r["EVENT_TYPE"] == "Incidence" and re.fullmatch(r"\d{4}-\d{4}", r["YEAR"]):
                keep[(r["YEAR"], r["SITE"], r["SEX"], r["AGE"])] = (num(r["COUNT"]), num(r["POPULATION"]))
    span = max(y for y, _, _, _ in keep)
    out = {}
    for sid, site in SITES.items():
        out[sid] = {}
        for sex in ("Female", "Male"):
            vals = [keep.get((span, site, sex, b)) for b in CANCER_BANDS]
            if all(v is None or not v[0] for v in vals):
                continue
            out[sid][sex[0]] = [round(1e5 * (v[0] or 0) / v[1], 3) if v and v[1] else 0 for v in vals]
    return out, span


# --- Places: each state against the whole country ------------------------------------------------------------------
STATE_CAUSES = {"All causes": "all", "Heart disease": "ihd", "Stroke": "stroke", "CLRD": "copd", "Diabetes": "diabetes", "Alzheimer's disease": "alzheimer", "Kidney disease": "kidney", "Unintentional injuries": "accidents", "Suicide": "suicide"}


def state_deaths():
    """{state: {cause: its age-adjusted death rate over the country's}}, 2015-2017 (deaths-weighted average of the years' rates)."""
    path = f"{CACHE}/lcod.json"
    if not os.path.exists(path):
        q = urllib.parse.urlencode({"$where": "year >= 2015", "$limit": 50000})
        req = urllib.request.Request(f"https://data.cdc.gov/resource/bi63-dtpu.json?{q}", headers={"User-Agent": "health-tab-build/1.0"})
        open(path, "wb").write(urllib.request.urlopen(req, timeout=300).read())
    rates = {}
    for r in json.load(open(path)):
        cause = STATE_CAUSES.get(r["cause_name"])
        if cause and r.get("aadr"):
            rates.setdefault((r["state"], cause), []).append(float(r["aadr"]))
    out = {}
    for (state, cause), xs in rates.items():
        if state == "United States":
            continue
        us = rates[("United States", cause)]
        out.setdefault(state, {})[cause] = round((sum(xs) / len(xs)) / (sum(us) / len(us)), 3)
    return out


STATE_SITES = {v: k for k, v in SITES.items() if k != "all-cancer"}


def uscs_rates(name, keep):
    """Age-adjusted new-cancer rates from one of U.S. Cancer Statistics' files: {(years, area, site, sex): rate}."""
    out = {}
    with zipfile.ZipFile(f"{CACHE}/uscs.zip") as z, z.open(name) as f:
        for r in csv.DictReader((line.decode("latin-1") for line in f), delimiter="|"):
            site = STATE_SITES.get(r["SITE"])
            if site and r["RACE"] == "All Races" and r["EVENT_TYPE"] == "Incidence" and re.fullmatch(r"\d{4}-\d{4}", r["YEAR"]) and r["SEX"] in ("Female", "Male"):
                rate = num(r["AGE_ADJUSTED_RATE"])
                if rate:
                    out[(r["YEAR"], r.get("AREA", "United States"), site, r["SEX"][0])] = rate
    return out


def state_cancers():
    """{state: {site: {sex: its age-adjusted new-cancer rate over the country's}}}: the state file against the national one
    (a state missing from the latest years, as Indiana is, is left out: its hero gets the country's rates)."""
    states = uscs_rates("BYAREA.TXT", True)
    us = uscs_rates("BYSITE.TXT", False)
    span = max(y for y, _, _, _ in states)
    out = {}
    for (y, area, site, sex), rate in states.items():
        base = us.get((span, "United States", site, sex))
        if y == span and base:
            out.setdefault(area, {}).setdefault(site, {})[sex] = round(rate / base, 3)
    return out, span


# --- Air: fine particles (PM2.5) where people live ------------------------------------------------------------------
# CDC's Environmental Public Health Tracking Network: EPA's Downscaler model of daily PM2.5 by county (public domain; for
# statistical reporting and analysis only), averaged over 2019 by county, then over each state weighted by the counties'
# 2019 populations (Census Bureau estimates). The model covers the lower 48 states and DC (not Alaska or Hawaii).
PM_URL = "https://data.cdc.gov/resource/53mz-4zqd.json"
CENSUS_COUNTIES = "https://www2.census.gov/programs-surveys/popest/datasets/2010-2019/counties/totals/co-est2019-alldata.csv"


def air():
    pm_path, pop_path = f"{CACHE}/pm25_county_2019.json", f"{CACHE}/co-est2019-alldata.csv"
    if not os.path.exists(pm_path):
        q = urllib.parse.urlencode({"$select": "statefips,countyfips,avg(pm25_pop_pred) as pm", "$where": "year='2019'", "$group": "statefips,countyfips", "$limit": 5000})
        req = urllib.request.Request(f"{PM_URL}?{q}", headers={"User-Agent": "health-tab-build/1.0"})
        open(pm_path, "wb").write(urllib.request.urlopen(req, timeout=300).read())
    if not os.path.exists(pop_path):
        req = urllib.request.Request(CENSUS_COUNTIES, headers={"User-Agent": "health-tab-build/1.0"})
        open(pop_path, "wb").write(urllib.request.urlopen(req, timeout=300).read())
    pm = {(int(r["statefips"]), int(r["countyfips"])): float(r["pm"]) for r in json.load(open(pm_path))}
    names, sums, people = {}, {}, []
    for r in csv.DictReader(open(pop_path, encoding="latin-1")):
        s, c = int(r["STATE"]), int(r["COUNTY"])
        if r["SUMLEV"] != "050":
            names[s] = r["STNAME"]
        elif (s, c) in pm:
            n = int(r["POPESTIMATE2019"])
            a = sums.setdefault(s, [0.0, 0])
            a[0] += n * pm[(s, c)]
            a[1] += n
            people.append((pm[(s, c)], n))
    total = sum(n for _, n in people)
    mean = sum(x * n for x, n in people) / total
    sd = (sum(n * (x - mean) ** 2 for x, n in people) / total) ** 0.5
    return {
        "source": "CDC Environmental Public Health Tracking Network (EPA Downscaler model), 2019, weighted by county population",
        "us": round(mean, 2),
        "sd": round(sd, 2),
        "states": {names[s]: round(a[0] / a[1], 2) for s, a in sorted(sums.items())},
    }


# --- Burden by state -------------------------------------------------------------------------------------------------
SOS = "https://www.cdc.gov/nchs/state-stats/deaths"
SOS_CAUSES = ["accidents", "alzheimers", "cancer", "diabetes", "drug-overdose", "flu-pneumonia", "heart-disease", "homicide", "hypertension", "kidney-disease", "liver-disease", "parkinsons-disease", "respiratory-disease", "stroke", "suicide", "infant-mortality"]
BRFSS = "https://data.cdc.gov/resource/dttw-5yxu.json"
# key: (topic, the question as it starts, the answer counted)
BRFSS_ITEMS = {
    "diabetes": ("Diabetes", "Have you ever been told by a doctor that you have diabetes?", "Yes"),
    "depression": ("Depression", "Ever told you that you have a form of depression?", "Yes"),
    "copd": ("COPD", "Ever told you have COPD?", "Yes"),
    "asthma": ("Asthma", "Adults who have been told they currently have asthma", "Yes"),
    "arthritis": ("Arthritis", "Adults who have been told they have arthritis", "Yes"),
    "kidney": ("Kidney", "Ever told you have kidney disease?", "Yes"),
    "chd": ("Cardiovascular Disease", "Respondents that have ever reported having coronary heart disease", "Reported having MI or CHD"),
    "stroke": ("Cardiovascular Disease", "Ever told you had a stroke?", "Yes"),
}
# Risk factors (each state's own exposures, for its burden by risk factor), the same way.
BRFSS_EXPOSURES = {
    "smoking": ("Current Smoker Status", "Adults who are current smokers", "Yes"),
    "former": ("Smoker Status", "Four Level Smoking Status", "Former smoker"),
    "underweight": ("BMI Categories", "Weight classification by Body Mass Index", "Underweight (BMI 12.0-18.4)"),
    "overweight": ("BMI Categories", "Weight classification by Body Mass Index", "Overweight (BMI 25.0-29.9)"),
    "obese": ("BMI Categories", "Weight classification by Body Mass Index", "Obese (BMI 30.0 - 99.8)"),
    "inactive": ("Exercise", "During the past month, did you participate in any physical activities?", "No"),
    "active": ("Aerobic Activity", "Participated in 150 minutes or more of Aerobic Physical Activity per week", "Yes"),
    "highbp": ("High Blood Pressure", "Adults who have been told they have high blood pressure", "Yes"),
    "highchol": ("Cholesterol High", "Adults who have had their blood cholesterol checked and have been told it was high", "Yes"),
    "heavydrink": ("Heavy Drinking", "Heavy drinkers", "Meet criteria for heavy drinking"),
    "lowfruit": ("Fruit Consumption", "Consumed fruit less than one time per day", "Less than one time per day"),
    "lowveg": ("Vegetable Consumption", "Consumed vegetables less than one time per day", "Less than one time per day"),
}
BRFSS_AGES = {"18-24": (18, 25), "25-34": (25, 35), "35-44": (35, 45), "45-54": (45, 55), "55-64": (55, 65), "65+": (65, 200)}
CENSUS_STATES = "https://www2.census.gov/programs-surveys/popest/datasets/2010-2019/state/detail/sc-est2019-agesex-civ.csv"


def fetch(url, path, timeout=300):
    """A file, kept in the cache (written only once it has all come). Through curl, as www.cdc.gov turns away Python's."""
    if not os.path.exists(path):
        r = subprocess.run(["curl", "-sfL", "-m", str(timeout), "-o", f"{path}.part", url], capture_output=True, text=True)
        if r.returncode != 0:
            raise SystemExit(f"couldn't get {url} (curl {r.returncode})")
        os.replace(f"{path}.part", path)
    return path


def state_people():
    """{state: [people at each single year of age, 0 to 85+]}, 2019 (the 50 states and DC)."""
    out = {}
    for r in csv.DictReader(open(fetch(CENSUS_STATES, f"{CACHE}/sc-est2019-agesex-civ.csv"), encoding="latin-1")):
        if r["SUMLEV"] == "040" and r["SEX"] == "0" and int(r["AGE"]) < 999:
            out.setdefault(r["NAME"], [0] * 86)[int(r["AGE"])] = int(r["POPEST2019_CIV"])
    return out


def sos_rates(cause):
    """A Stats of the States cause's 2019 rates: {state abbreviation: rate}. Its page names the data file behind its map."""
    page = open(fetch(f"{SOS}/{cause}.html", f"{CACHE}/sos_{cause}.html"), encoding="utf-8", errors="ignore").read()
    path = re.search(r"/nchs/pressroom/sosmap/[^\"]*\.json", page).group(0)
    data = json.load(open(fetch(f"https://www.cdc.gov{path}", f"{CACHE}/sos_{cause}.json")))
    # Too few deaths for a reliable rate ("Unreliable", "Suppressed"): left out, so the state gets the country's.
    return {r["STATE"]: float(r["RATE"]) for r in data["data"] if r.get("YEAR") == "2019" and num(str(r.get("RATE"))) is not None}


def brfss_rows(key):
    topic, question, answer = BRFSS_ITEMS.get(key) or BRFSS_EXPOSURES[key]
    q = urllib.parse.urlencode(
        {
            "$select": "locationabbr,locationdesc,question,break_out,data_value",
            "$where": f"year='2019' AND topic='{topic}' AND response='{answer}' AND break_out_category in('Age Group','Overall')",
            "$limit": 5000,
        }
    )
    rows = json.load(open(fetch(f"{BRFSS}?{q}", f"{CACHE}/brfss_{key}.json")))
    return [r for r in rows if r["question"].startswith(question) and r.get("data_value")]


def state_burden(air=None):
    people = state_people()
    names = {}
    # Deaths by cause: each state's age-adjusted rate over the states' population-weighted average.
    total = {s: sum(p) for s, p in people.items()}
    deaths = {}
    abbr = {}
    for key in BRFSS_ITEMS:
        for r in brfss_rows(key):
            abbr[r["locationabbr"]] = r["locationdesc"]
    for cause in SOS_CAUSES:
        rates = {abbr[a]: v for a, v in sos_rates(cause).items() if abbr.get(a) in people}
        us = sum(total[s] * v for s, v in rates.items()) / sum(total[s] for s in rates)
        deaths[cause] = {s: round(v / us, 3) for s, v in sorted(rates.items())}
        names[cause] = round(us, 2)
    # Cancer deaths by site and sex: the state file against the national one, the latest years both have.
    def mortality(name):
        out = {}
        with zipfile.ZipFile(f"{CACHE}/uscs.zip") as z, z.open(name) as f:
            for r in csv.DictReader((line.decode("latin-1") for line in f), delimiter="|"):
                if r["RACE"] == "All Races" and r["EVENT_TYPE"] == "Mortality" and re.fullmatch(r"\d{4}-\d{4}", r["YEAR"]) and r["SEX"] in ("Female", "Male"):
                    rate = num(r["AGE_ADJUSTED_RATE"])
                    if rate:
                        out[(r["YEAR"], r.get("AREA", "United States"), r["SITE"], r["SEX"][0])] = rate
        return out
    st, us = mortality("BYAREA.TXT"), mortality("BYSITE.TXT")
    span = max(y for y, _, _, _ in st)
    cancers = {}
    for (y, area, site, sex), rate in st.items():
        base = us.get((span, "United States", site, sex))
        if y == span and base and area in people:
            cancers.setdefault(site, {}).setdefault(area, {})[sex] = round(rate / base, 3)
    # Long-term conditions and risk factors: each age group's share, age-standardised to the country's adults.
    by_group = {s: {g: sum(p[lo:min(hi, 86)]) for g, (lo, hi) in BRFSS_AGES.items()} for s, p in people.items()}
    weights = {g: sum(by_group[s][g] for s in people) for g in BRFSS_AGES}

    def standardised(keys, prefix):
        out = {}
        for key in keys:
            prev = {}
            for r in brfss_rows(key):
                s = r["locationdesc"]
                if s in people:
                    prev.setdefault(s, {})[r["break_out"]] = float(r["data_value"]) / 100
            # Age groups no state reports (too few people with it, as for kidney disease at 18-24) are left out.
            ages = [g for g in BRFSS_AGES if any(g in prev[s] for s in prev)]
            us_by = {g: sum(by_group[s][g] * prev[s][g] for s in prev if g in prev[s]) / sum(by_group[s][g] for s in prev if g in prev[s]) for g in ages}
            counted = sum(weights[g] for g in ages)
            us_std = sum(weights[g] * us_by[g] for g in ages) / counted
            out[key] = {}
            for s, p in sorted(prev.items()):
                # A suppressed age group takes the country's share for it.
                std = sum(weights[g] * p.get(g, us_by[g]) for g in ages) / counted
                out[key][s] = round(std / us_std, 3)
            names[f"{prefix}:{key}"] = round(100 * us_std, 2)
        return out

    illness = standardised(BRFSS_ITEMS, "illness")
    exposures = standardised(BRFSS_EXPOSURES, "exposure")
    if air:
        # Fine particles where people live (µg/m³, not a ratio), from air() above.
        exposures["pm25"] = air["states"]
        names["exposure:pm25"] = air["us"]
    return {
        "source": "NCHS Stats of the States (age-adjusted death rates, 2019); U.S. Cancer Statistics (cancer deaths, " + span + "); CDC BRFSS 2019 (long-term conditions and risk factors, age-standardised); EPA PM2.5 (CDC tracking); Census Bureau 2019 populations",
        "year": 2019,
        "states": sorted(people),
        "us": names,
        "deaths": deaths,
        "cancers": {"span": span, "ratios": cancers},
        "illness": illness,
        "exposures": exposures,
    }


# --- Burden of disease (WHO Global Health Estimates) ----------------------------------------------------------------
GHE = "https://cdn.who.int/media/docs/default-source/gho-documents/global-health-estimates"
GHE_FILES = {"daly": "daly_bycountry_age_sex_2019_2026-10-01.xlsx", "yld": "yld_bycountry_age_sex_2019_2026-10-01.xlsx"}
GHE_AGES = ["0-4", "5-14", "15-29", "30-49", "50-59", "60-69", "70+"]
GHE_AGE_SPANS = [[0, 5], [5, 15], [15, 30], [30, 50], [50, 60], [60, 70], [70, 100]]


def ghe(kind):
    """{(sex, code): [the United States' value in each age group]} ('000), the causes' names and levels, and the population ('000)."""
    import openpyxl

    path = f"{CACHE}/{GHE_FILES[kind]}"
    if not os.path.exists(path):
        req = urllib.request.Request(f"{GHE}/{GHE_FILES[kind]}", headers={"User-Agent": "Mozilla/5.0 (health-tab-build)"})
        open(path, "wb").write(urllib.request.urlopen(req, timeout=900).read())
    wb = openpyxl.load_workbook(path, read_only=False)
    values, names, pop = {}, {}, {}
    for a, sheet in enumerate(GHE_AGES):
        rows = list(wb[sheet].iter_rows(values_only=True))
        head = next(r for r in rows if r and "USA" in r)
        us = head.index("USA")
        for r in rows:
            sex = {"Males": "M", "Females": "F"}.get(r[0])
            if not sex:
                continue
            v = r[us] if isinstance(r[us], (int, float)) else 0.0
            if r[1] is None and isinstance(r[3], str) and r[3].startswith("Population"):
                pop.setdefault(sex, [0.0] * len(GHE_AGES))[a] = v
                continue
            if not isinstance(r[1], int):
                continue
            labels = [c for c in r[2:7] if c is not None]
            level = next(i for i, c in enumerate(r[2:7]) if c is not None)
            names[r[1]] = (str(labels[-1]).strip(), level)
            values.setdefault((sex, r[1]), [0.0] * len(GHE_AGES))[a] = v
    return values, names, pop


def burden():
    daly, names, pop = ghe("daly")
    yld, _, _ = ghe("yld")
    codes = sorted(names)
    causes = []
    for i, c in enumerate(codes):
        name, level = names[c]
        # A cause with no causes under it (the next on the list isn't deeper).
        leaf = i + 1 == len(codes) or names[codes[i + 1]][1] <= level
        causes.append(
            {
                "code": c,
                "name": name,
                "level": level,
                "leaf": leaf,
                "daly": {sex: [round(x, 4) for x in daly.get((sex, c), [0] * 7)] for sex in ("F", "M")},
                "yld": {sex: [round(x, 4) for x in yld.get((sex, c), [0] * 7)] for sex in ("F", "M")},
            }
        )
    return {
        "source": "WHO Global Health Estimates 2023 (Geneva: World Health Organization, 2026), United States, 2019",
        "year": 2019,
        "ages": GHE_AGE_SPANS,
        "population": {sex: [round(x, 3) for x in v] for sex, v in pop.items()},
        "causes": causes,
    }


if __name__ == "__main__":
    deaths = death_rates()
    cancers, span = cancer_rates()
    state_d = state_deaths()
    state_c, cancer_span = state_cancers()
    print("states", len(state_d), len(state_c), cancer_span, flush=True)
    pm25 = air()
    print("air", pm25["us"], pm25["sd"], len(pm25["states"]), flush=True)
    os.makedirs(f"{PUBLIC}/health", exist_ok=True)
    sb = state_burden(pm25)
    json.dump(
        {
            "deaths": {"source": "CDC WONDER, Underlying Cause of Death (NCHS), United States, 2019", "ages": DEATH_AGES, "rates": deaths},
            "cancers": {"source": f"U.S. Cancer Statistics (CDC and NCI), new cancers, United States, {span}", "ages": CANCER_AGES, "rates": cancers},
            "per": 100000,
            "places": {
                "source": f"Deaths: NCHS Leading Causes of Death, age-adjusted, 2015-2017; cancers: U.S. Cancer Statistics, age-adjusted, {cancer_span}",
                "deaths": state_d,
                "cancers": state_c,
                # Each state's people, so the hero's habits are compared with theirs (lib/health/risk.ts populationFrom).
                "people": {
                    "us": {k: v for k, v in sb["us"].items() if k.startswith("exposure:") or k == "illness:diabetes"},
                    "exposures": {k: v for k, v in sb["exposures"].items() if k != "pm25"} | {"pm25": pm25["states"]},
                    "diabetes": sb["illness"]["diabetes"],
                    "overdose": sb["deaths"]["drug-overdose"],
                },
            },
            "air": pm25,
        },
        open(f"{PUBLIC}/health/baseline.json", "w"),
        separators=(",", ":"),
    )
    print("causes", list(deaths), "cancers", list(cancers), span, flush=True)
    b = burden()
    json.dump(b, open(f"{PUBLIC}/health/burden.json", "w"), separators=(",", ":"))
    json.dump(sb, open(f"{PUBLIC}/health/states.json", "w"), separators=(",", ":"))
    print("states burden", len(sb["states"]), "causes", len(sb["deaths"]), "cancer sites", len(sb["cancers"]["ratios"]), sb["cancers"]["span"], "conditions", len(sb["illness"]), "US", sb["us"], flush=True)
    total = sum(sum(c["daly"]["F"]) + sum(c["daly"]["M"]) for c in b["causes"] if c["code"] == 0)
    print("burden causes", len(b["causes"]), "leaves", sum(c["leaf"] for c in b["causes"]), "US DALYs (000)", round(total), "population (000)", round(sum(b["population"]["F"]) + sum(b["population"]["M"])), flush=True)

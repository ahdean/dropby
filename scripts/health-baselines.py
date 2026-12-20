"""
The average person's yearly risks, for the Health tab's hero (src/lib/health/risk.ts): how many people of each age and sex
in the United States die of each leading cause in a year, and how many are found to have each common cancer.

Where it comes from:
  - deaths: CDC WONDER, Underlying Cause of Death 1999-2020 (National Center for Health Statistics), year 2019 (the last
    before COVID-19 changed them), by ten-year age group and sex, all causes and the leading causes on the ICD-10
    "113 selected causes" list. WONDER's data use terms: statistical reporting and analysis only, no attempt to identify
    anyone; small counts are suppressed (fewer than 10 deaths), and taken here as none.
  - cancers: U.S. Cancer Statistics (CDC and the National Cancer Institute), new cancers in 2018-2022, by five-year age
    group and sex, all races (the public ASCII files).

What it writes: <public>/health/baseline.json (rates per 100,000 people a year, by age group and sex).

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


if __name__ == "__main__":
    deaths = death_rates()
    cancers, span = cancer_rates()
    os.makedirs(f"{PUBLIC}/health", exist_ok=True)
    json.dump(
        {
            "deaths": {"source": "CDC WONDER, Underlying Cause of Death (NCHS), United States, 2019", "ages": DEATH_AGES, "rates": deaths},
            "cancers": {"source": f"U.S. Cancer Statistics (CDC and NCI), new cancers, United States, {span}", "ages": CANCER_AGES, "rates": cancers},
            "per": 100000,
        },
        open(f"{PUBLIC}/health/baseline.json", "w"),
        separators=(",", ":"),
    )
    print("causes", list(deaths), "cancers", list(cancers), span, flush=True)

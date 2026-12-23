"""
How US adults are spread across the Health tab's risk factors, from public survey data, written as
src/lib/health/survey-data.ts. The risk model uses these to set each relative risk against the average person
("centring"), in place of the approximations it used before.

  python3 scripts/health_surveys.py <cache dir> src/lib/health/survey-data.ts

Needs pandas (to read NHANES's SAS transport files) and pdftotext (poppler) for the NCI report. Downloads into the
cache what isn't there:

  NHIS 2019 adult file (NCHS): smoking now and before, by sex and age.
  NHANES August 2021 release of 2017–March 2020 pre-pandemic data (NCHS): measured BMI, systolic blood pressure
    (oscillometric, the mean of up to three readings), total cholesterol, leisure-time exercise, and drinking, adults 20+,
    weighted with the survey's own weights (examination: WTMECPRP; interview: WTINTPRP).
  NCI, Usual Dietary Intakes: U.S. Population, 2007–2010: means and percentiles of usual intake, as published.

Every number written is either as published (NCI's percentiles) or a weighted share, mean or quantile of the survey's own
records; the few choices this needs are written beside each table in the output and in docs/health-methods-log.md.
"""
import json, math, os, re, subprocess, sys

import pandas as pd

CACHE, OUT = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)
NHANES = "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/{}.xpt"
NHIS = "https://ftp.cdc.gov/pub/Health_Statistics/NCHS/Datasets/NHIS/2019/adult19csv.zip"
NCI = "https://epi.grants.cancer.gov/diet/usualintakes/national-data-usual-dietary-intakes-2007-to-2010.pdf"


def fetch(url, name):
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        r = subprocess.run(["curl", "-sfL", "-m", "600", "-o", path + ".part", url])
        if r.returncode:
            raise SystemExit(f"couldn't get {url}")
        os.replace(path + ".part", path)
    return path


def xpt(name):
    d = pd.read_sas(fetch(NHANES.format(name), name + ".xpt"), format="xport", encoding="latin-1")
    return d.set_index("SEQN")


def wquantiles(x, w, probs):
    """Weighted quantiles (the value below which that share of the weight falls)."""
    o = x.argsort()
    x, w = x.values[o], w.values[o]
    c = (w.cumsum() - w / 2) / w.sum()
    return [float(pd.Series(x).iloc[min(len(x) - 1, max(0, (c < p).sum()))]) for p in probs]


SEXES = {1: "M", 2: "F"}
NINE = [(i + 0.5) / 9 for i in range(9)]


def r(x, n=4):
    return float(f"{x:.{n}g}")


def smoking():
    """NHIS 2019: shares who smoke now (every day or some days) and who used to, by sex and age (18–24, 25–44, 45–64, 65+)."""
    import zipfile

    z = zipfile.ZipFile(fetch(NHIS, "adult19csv.zip"))
    d = pd.read_csv(z.open("adult19.csv"), usecols=["SMKCIGST_A", "AGEP_A", "SEX_A", "WTFA_A"])
    d = d[d.SMKCIGST_A.isin([1, 2, 3, 4]) & d.SEX_A.isin([1, 2]) & (d.AGEP_A < 97)]
    out = {}
    for sx, s in SEXES.items():
        rows = []
        for lo, hi in [(18, 25), (25, 45), (45, 65), (65, 200)]:
            g = d[(d.SEX_A == sx) & (d.AGEP_A >= lo) & (d.AGEP_A < hi)]
            w = g.WTFA_A
            rows.append([r(w[g.SMKCIGST_A.isin([1, 2])].sum() / w.sum()), r(w[g.SMKCIGST_A == 3].sum() / w.sum())])
        out[s] = rows
    return out


def nhanes():
    demo = xpt("P_DEMO")[["RIDAGEYR", "RIAGENDR", "WTMECPRP", "WTINTPRP"]]
    adults = demo[demo.RIDAGEYR >= 20]
    out = {}
    # BMI in the Global BMI Mortality Collaboration's bands: each band's share and the mean BMI in it, by sex and age.
    bmi = adults.join(xpt("P_BMX")[["BMXBMI"]], how="inner").dropna(subset=["BMXBMI"])
    bmi = bmi[bmi.WTMECPRP > 0]
    edges = [0, 18.5, 20, 22.5, 25, 27.5, 30, 35, 40, 1000]
    out["bmi"] = {}
    for sx, s in SEXES.items():
        out["bmi"][s] = []
        for lo, hi in [(20, 40), (40, 60), (60, 200)]:
            g = bmi[(bmi.RIAGENDR == sx) & (bmi.RIDAGEYR >= lo) & (bmi.RIDAGEYR < hi)]
            bands = []
            for a, b in zip(edges, edges[1:]):
                h = g[(g.BMXBMI >= a) & (g.BMXBMI < b)]
                share = h.WTMECPRP.sum() / g.WTMECPRP.sum()
                mean = (h.BMXBMI * h.WTMECPRP).sum() / h.WTMECPRP.sum() if len(h) else (a + min(b, 60)) / 2
                bands.append([r(mean), r(share)])
            out["bmi"][s].append(bands)
    # Systolic pressure and total cholesterol: nine equal slices of each sex and decade (20s … 80+), each slice's middle value.
    bp = adults.join(xpt("P_BPXO")[["BPXOSY1", "BPXOSY2", "BPXOSY3"]], how="inner")
    bp["sys"] = bp[["BPXOSY1", "BPXOSY2", "BPXOSY3"]].mean(axis=1)
    bp = bp.dropna(subset=["sys"])
    bp = bp[bp.WTMECPRP > 0]
    tc = adults.join(xpt("P_TCHOL")[["LBXTC"]], how="inner").dropna(subset=["LBXTC"])
    tc = tc[tc.WTMECPRP > 0]
    for key, d, col in [("systolic", bp, "sys"), ("cholesterol", tc, "LBXTC")]:
        out[key] = {}
        for sx, s in SEXES.items():
            out[key][s] = []
            for dec in range(7):
                lo, hi = 20 + 10 * dec, (30 + 10 * dec if dec < 6 else 200)
                g = d[(d.RIAGENDR == sx) & (d.RIDAGEYR >= lo) & (d.RIDAGEYR < hi)]
                out[key][s].append([r(v) for v in wquantiles(g[col], g.WTMECPRP, NINE)])
    # Leisure-time exercise in MET-hours a week, counted as Arem 2015 counts it (moderate 3 METs, vigorous 6: its 7.5 MET-hours
    # is 150 minutes of moderate activity), in Arem's bands: each band's share and mean, by sex and age.
    pa = adults.join(xpt("P_PAQ")[["PAQ650", "PAQ655", "PAD660", "PAQ665", "PAQ670", "PAD675"]], how="inner")
    pa = pa[pa.WTINTPRP > 0]

    def minutes(yes, days, mins):
        ok = (pa[yes] == 2) | ((pa[yes] == 1) & pa[days].between(1, 7) & pa[mins].between(1, 1440))
        return ok, ((pa[yes] == 1) * pa[days].fillna(0) * pa[mins].fillna(0)).where(ok)

    ok_v, vig = minutes("PAQ650", "PAQ655", "PAD660")
    ok_m, mod = minutes("PAQ665", "PAQ670", "PAD675")
    pa["met"] = (6 * vig.fillna(0) + 3 * mod.fillna(0)) / 60
    pa = pa[ok_v & ok_m]
    met_edges = [0, 1e-9, 7.5, 15, 22.5, 40, 75, 1e9]
    out["exercise"] = {}
    for sx, s in SEXES.items():
        out["exercise"][s] = []
        for lo, hi in [(20, 40), (40, 60), (60, 200)]:
            g = pa[(pa.RIAGENDR == sx) & (pa.RIDAGEYR >= lo) & (pa.RIDAGEYR < hi)]
            bands = []
            for i, (a, b) in enumerate(zip(met_edges, met_edges[1:])):
                h = g[(g.met == 0)] if i == 0 else g[(g.met >= a) & (g.met < b) & (g.met > 0)]
                share = h.WTINTPRP.sum() / g.WTINTPRP.sum()
                mean = (h.met * h.WTINTPRP).sum() / h.WTINTPRP.sum() if len(h) else 0
                bands.append([r(mean), r(share)])
            out["exercise"][s].append(bands)
    # Drinking: drinks a week from how often (in the past year) times how many on a drinking day. How often is turned into a
    # week by each answer's middle ("nearly every day": 5.5 a week; "2 to 3 times a month": 2.5 a month; and so on).
    al = adults.join(xpt("P_ALQ")[["ALQ111", "ALQ121", "ALQ130"]], how="inner")
    al = al[al.WTINTPRP > 0]
    per_week = {0: 0, 1: 7, 2: 5.5, 3: 3.5, 4: 2, 5: 1, 6: 2.5 * 12 / 52, 7: 12 / 52, 8: 9 / 52, 9: 4.5 / 52, 10: 1.5 / 52}
    freq = al.ALQ121.round()
    never = al.ALQ111 == 2
    former = (al.ALQ111 == 1) & (freq == 0)
    drinks = freq.map(per_week) * al.ALQ130.where(al.ALQ130.between(1, 50))
    known = never | former | drinks.notna()
    al = al[known].assign(dw=drinks[known].fillna(0), never=never[known], former=former[known])
    out["drinks"] = {}
    for sx, s in SEXES.items():
        g = al[al.RIAGENDR == sx]
        w = g.WTINTPRP
        gpd = g.dw * 14 / 7  # grams a day, at 14 g a drink (a US standard drink)
        cur = ~(g.never | g.former)
        cats = {
            "never": w[g.never].sum(),
            "former": w[g.former].sum(),
            "occasional": w[cur & (gpd < 1.3)].sum(),
            "low": w[cur & (gpd >= 1.3) & (gpd < 25)].sum(),
            "medium": w[cur & (gpd >= 25) & (gpd < 45)].sum(),
            "high": w[cur & (gpd >= 45) & (gpd < 65)].sum(),
            "higher": w[cur & (gpd >= 65)].sum(),
        }
        tot = sum(cats.values())
        out["drinks"][s] = {
            "zhao": {k: r(v / tot) for k, v in cats.items()},
            # Twenty equal slices of drinks a week (non-drinkers as 0), each slice's middle.
            "slices": [r(v) for v in wquantiles(g.dw, w, [(i + 0.5) / 20 for i in range(20)])],
        }
    return out


def nci():
    """NCI usual intakes, 2007–2010: mean and the 5th, 10th, 25th, 50th, 75th, 90th and 95th percentiles, as published, by
    sex and age (19–30, 31–50, 51–70, 71+), for the food groups the model uses."""
    pdf = fetch(NCI, "nci-usual-intakes-2007-2010.pdf")
    txt = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True).stdout
    wanted = {"A.1": "fruit", "A.6": "vegetables", "A.18": "wholeGrains", "A.24": "meat", "A.25": "curedMeat", "A.31": "nuts"}
    out = {}
    starts = [(m.start(), m.group(1)) for m in re.finditer(r"Table (A\.\d+)\. [^\n]*Means, percentiles", txt)]
    # The table of contents lists each table first; the table itself is the second time its title appears.
    seen = {}
    for pos, tab in starts:
        seen.setdefault(tab, []).append(pos)
    for tab, name in wanted.items():
        body_start = seen[tab][1]
        nxt = min([p for p, t in starts if p > body_start and t != tab] or [len(txt)])
        body = txt[body_start:nxt]
        rows, sex = {}, None
        for line in body.splitlines():
            m = re.match(r"\s*(Males|Females)?\s+(19–30|31–50|51–70|71\+)\s+[\d,]+\s+([\d.\s]+)$", line)
            if m:
                if m.group(1):
                    sex = "M" if m.group(1) == "Males" else "F"
                nums = [float(x) for x in m.group(3).split()]
                if len(nums) == 8:
                    rows.setdefault(sex, []).append(nums)
            elif re.match(r"\s*(Males|Females)\b", line):
                sex = "M" if "Males" in line else "F"
        assert all(len(rows.get(s, [])) == 4 for s in "MF"), (tab, {s: len(v) for s, v in rows.items()})
        out[name] = rows
    return out


def main():
    data = {"smoking": smoking(), **nhanes(), "diet": nci()}
    src = {
        "smoking": "NHIS 2019 adult file (NCHS), weighted",
        "nhanes": "NHANES 2017–March 2020 pre-pandemic (NCHS), adults 20+, weighted",
        "diet": "NCI, Usual Dietary Intakes: U.S. Population, 2007–2010 (tables A.1, A.6, A.18, A.24, A.25, A.31)",
    }
    with open(OUT, "w") as f:
        f.write("// Made by scripts/health_surveys.py from public survey data; don't edit by hand.\n")
        f.write("// " + "; ".join(src.values()) + ".\n\n")
        f.write(f"export const SURVEY_SOURCES = {json.dumps(src, ensure_ascii=False)} as const;\n\n")
        f.write("/** NHIS 2019: [smoke now, used to smoke] by sex and age (18–24, 25–44, 45–64, 65+). */\n")
        f.write(f"export const SMOKING: Record<\"F\" | \"M\", [number, number][]> = {json.dumps(data['smoking'])};\n\n")
        f.write("/** NHANES 2017–2020: [mean BMI, share] in each Global BMI Mortality Collaboration band (<18.5, 18.5–20, 20–22.5,\n * 22.5–25, 25–27.5, 27.5–30, 30–35, 35–40, 40+), by sex and age (20–39, 40–59, 60+). */\n")
        f.write(f"export const BMI_BANDS_US: Record<\"F\" | \"M\", [number, number][][]> = {json.dumps(data['bmi'])};\n\n")
        f.write("/** NHANES 2017–2020: nine equal slices' middle values by sex and decade (20s … 80+): systolic pressure (mmHg, the\n * mean of up to three oscillometric readings) and total cholesterol (mg/dL). */\n")
        f.write(f"export const SYSTOLIC_US: Record<\"F\" | \"M\", number[][]> = {json.dumps(data['systolic'])};\n")
        f.write(f"export const CHOLESTEROL_US: Record<\"F\" | \"M\", number[][]> = {json.dumps(data['cholesterol'])};\n\n")
        f.write("/** NHANES 2017–2020: [mean, share] in Arem 2015's bands of leisure-time MET-hours a week (0, under 7.5, 7.5–15,\n * 15–22.5, 22.5–40, 40–75, 75+), by sex and age (20–39, 40–59, 60+). */\n")
        f.write(f"export const EXERCISE_US: Record<\"F\" | \"M\", [number, number][][]> = {json.dumps(data['exercise'])};\n\n")
        f.write("/** NHANES 2017–2020 drinking, by sex: shares in Zhao 2023's groups (never drank; used to; under 1.3, 1.3–25, 25–45,\n * 45–65, 65+ g a day), and twenty equal slices' middles of drinks a week. */\n")
        f.write(f"export const DRINKS_US: Record<\"F\" | \"M\", {{ zhao: Record<string, number>; slices: number[] }}> = {json.dumps(data['drinks'])};\n\n")
        f.write("/** NCI usual intakes, 2007–2010, as published: [mean, 5th, 10th, 25th, 50th, 75th, 90th, 95th percentile] by sex and\n * age (19–30, 31–50, 51–70, 71+): fruit and vegetables in cup-equivalents, whole grains, meat (not cured), cured meat\n * and nuts and seeds in ounce-equivalents. */\n")
        f.write(f"export const DIET_US: Record<string, Record<\"F\" | \"M\", number[][]>> = {json.dumps(data['diet'])};\n")
    print(json.dumps({k: (v if k != "diet" else list(v)) for k, v in data.items() if k in ("smoking",)}), flush=True)
    print("bmi M 40-59", data["bmi"]["M"][1])
    print("systolic F 50s", data["systolic"]["F"][3])
    print("exercise M 20-39", data["exercise"]["M"][0])
    print("drinks", {s: data["drinks"][s]["zhao"] for s in "MF"})
    print("diet fruit M", data["diet"]["fruit"]["M"])


if __name__ == "__main__":
    main()

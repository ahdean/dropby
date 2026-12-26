"""
What US adults who eat a food are like, and how well a day or two of recall measures what they usually eat: the numbers
behind the Health tab's "Why food evidence is hard" page.

  python3 scripts/nutrition/surveys.py <cache dir> public/health/nutrition/nhanes.json

NHANES, the August 2021 release of the 2017–March 2020 pre-pandemic data (NCHS, public domain). Adults 20 and over
with two reliable 24-hour recalls, weighted with the two-day dietary weights (WTDR2DPP). Foods are grouped by the
USDA food code's first digits (Food and Nutrient Database for Dietary Studies), as eaten: meat inside a mixed dish that
has its own code (a burrito, a pizza) isn't counted, which misses some of what people ate.

"Eats it" means it was reported on at least one of the two recalled days, so it is not usual intake. Shares are
standardised to the year 2000 US standard population's ages (20–39, 40–59, 60 and over; NCHS's Klein and Schoenborn
2001 weights) and to equal numbers of women and men, so that a difference isn't just age or sex. Intervals are 95%,
from a delete-one-PSU jackknife that follows the survey's design.
"""

import math, os, subprocess, sys
import numpy as np
import pandas as pd

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import packed  # noqa: E402

CACHE, OUT = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)
URL = "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/2017/DataFiles/{}.xpt"


def xpt(name):
    path = os.path.join(CACHE, name + ".xpt")
    if not os.path.exists(path):
        r = subprocess.run(["curl", "-sfL", "-m", "600", "-o", path + ".part", URL.format(name)])
        if r.returncode:
            raise SystemExit(f"couldn't get {name}")
        os.replace(path + ".part", path)
    return pd.read_sas(path, format="xport", encoding="latin-1")


# ---- people
P = xpt("P_DEMO").set_index("SEQN")[["RIAGENDR", "RIDAGEYR", "DMDEDUC2", "INDFMPIR", "SDMVSTRA", "SDMVPSU"]]
P = P.join(xpt("P_BMX").set_index("SEQN")[["BMXBMI"]])
P = P.join(xpt("P_SMQ").set_index("SEQN")[["SMQ020", "SMQ040"]])
P = P.join(xpt("P_PAQ").set_index("SEQN")[["PAQ650", "PAQ665"]])
P = P.join(xpt("P_ALQ").set_index("SEQN")[["ALQ111", "ALQ142"]])
P = P.join(xpt("P_DIQ").set_index("SEQN")[["DIQ010"]])
NUT = {
    "KCAL": "Energy",
    "FIBE": "Fibre",
    "SFAT": "Saturated fat",
    "SODI": "Sodium",
    "SUGR": "Sugars",
    "PROT": "Protein",
    "POTA": "Potassium",
    "VC": "Vitamin C",
    "CAFF": "Caffeine",
    "ALCO": "Alcohol",
}
for d in (1, 2):
    t = xpt(f"P_DR{d}TOT").set_index("SEQN")
    cols = {f"DR{d}T{k}": f"{k}{d}" for k in NUT}
    extra = {"DR1DRSTZ": "ok1", "WTDR2DPP": "w"} if d == 1 else {"DR2DRSTZ": "ok2"}
    P = P.join(t[list(cols) + list(extra)].rename(columns={**cols, **extra}))
P = P[(P.RIDAGEYR >= 20) & (P.ok1 == 1) & (P.ok2 == 1) & (P.w > 0)].copy()

# ---- foods, by USDA food code
desc = xpt("P_DRXFCD").set_index("DRXFDCD")["DRXFCLD"].str.lower()
code = desc.index.astype("int64").astype(str)
has = lambda *a: np.array([any(c.startswith(x) for x in a) for c in code])
says = lambda rx: desc.str.contains(rx, regex=True, na=False).values
diet = says(r"sugar[- ]free|\bdiet\b|low[- ]calorie|unsweetened|\blight\b")
G = {
    "procmeat": ("Processed meat", has("223", "226", "252")),
    "redmeat": ("Red meat, not processed", has("21", "22", "23") & ~has("223", "226")),
    "fish": ("Fish and seafood", has("26")),
    "nuts": ("Nuts and seeds", has("42", "43")),
    "fruit": ("Whole fruit", has("611", "62", "63")),
    "veg": ("Vegetables, not potatoes", has("72", "73", "74", "75") & ~says(r"ketchup|catsup|juice")),
    "wholegrain": (
        "Whole-grain bread, oats or brown rice",
        has("51", "56", "57") & says(r"whole wheat|whole-wheat|100% whole|whole grain|oatmeal|rice, brown|bulgur|quinoa"),
    ),
    "ssb": ("Sugary drinks", has("924", "925", "953") & ~diet),
    "asb": ("Diet drinks", has("924", "925", "953") & diet),
    "coffee": ("Coffee", has("921")),
    "fries": ("French fries", has("714")),
}
G = {k: (lab, set(desc.index[m])) for k, (lab, m) in G.items()}
grams = {}
for d in (1, 2):
    f = xpt(f"P_DR{d}IFF")[["SEQN", f"DR{d}IFDCD", f"DR{d}IGRMS"]]
    f.columns = ["SEQN", "code", "g"]
    for k, (_, codes) in G.items():
        grams[(k, d)] = f[f.code.isin(codes)].groupby("SEQN").g.sum()
for (k, d), s in grams.items():
    P[f"{k}_{d}"] = s.reindex(P.index).fillna(0)
for k in G:
    P["eat_" + k] = (P[f"{k}_1"] + P[f"{k}_2"] > 0).astype(float)

# ---- what else differs. Missing answers stay missing.
yes = lambda s, on, off: s.map({**{x: 1.0 for x in on}, **{x: 0.0 for x in off}})
smoke = pd.Series(np.nan, index=P.index)
smoke[P.SMQ020 == 2] = 0.0
smoke[P.SMQ040.isin([1, 2])] = 1.0
smoke[P.SMQ040 == 3] = 0.0
Q = {
    "smoke": ("Smoke cigarettes now", smoke),
    "college": ("Have a college degree", yes(P.DMDEDUC2, [5], [1, 2, 3, 4])),
    "poor": ("Family income under 1.3 times the poverty line", (P.INDFMPIR < 1.3).astype(float).where(P.INDFMPIR.notna())),
    "active": (
        "Do vigorous or moderate exercise in their free time",
        ((P.PAQ650 == 1) | (P.PAQ665 == 1)).astype(float).where(P.PAQ650.isin([1, 2]) & P.PAQ665.isin([1, 2])),
    ),
    "obese": ("Have a BMI of 30 or more (measured)", (P.BMXBMI >= 30).astype(float).where(P.BMXBMI.notna())),
}
AGE = {0: 0.3966, 1: 0.3718, 2: 0.2316}  # year 2000 standard population's shares of adults 20+: 20–39, 40–59, 60+
band = pd.cut(P.RIDAGEYR, [19, 39, 59, 200], labels=[0, 1, 2]).astype(int)
cell = band * 2 + (P.RIAGENDR == 2)
cw = np.array([AGE[c // 2] / 2 for c in range(6)]) / sum(AGE.values())


def std_mean(y, w, c):
    """Mean of y, standardised to the six age and sex cells."""
    n = np.bincount(c, weights=w * y, minlength=6)
    d = np.bincount(c, weights=w, minlength=6)
    return float((cw * n / d).sum())


strata = P.SDMVSTRA.values
psu = P.SDMVPSU.values
units = sorted(set(zip(strata, psu)))
nh = {h: len({b for a, b in units if a == h}) for h in set(strata)}


def jack(fn):
    """A statistic and its 95% interval: fn(weights) recalculated leaving out each sampling unit in turn."""
    w = P.w.values
    est = fn(w)
    var = 0.0
    for h, u in units:
        r = np.where(strata == h, np.where(psu == u, 0.0, w * nh[h] / (nh[h] - 1)), w)
        var += (nh[h] - 1) / nh[h] * (fn(r) - est) ** 2
    se = math.sqrt(var)
    return est, est - 1.96 * se, est + 1.96 * se


c = cell.values
pct = lambda t: [round(100 * x, 1) for x in t]
groups = {}
for k, (lab, _) in G.items():
    e = P["eat_" + k].values
    row = {"label": lab, "ate": pct(jack(lambda w: float((w * e).sum() / w.sum()))), "n": [int(e.sum()), int((1 - e).sum())], "who": {}, "with": {}}
    for q, (_, y) in Q.items():
        ok = y.notna().values
        yv = y.fillna(0).values
        row["who"][q] = [pct(jack(lambda w, s=s: std_mean(yv[ok & (e == s)], w[ok & (e == s)], c[ok & (e == s)]))) for s in (1, 0)]
    for k2 in G:
        if k2 != k:
            y2 = P["eat_" + k2].values
            row["with"][k2] = [round(100 * std_mean(y2[e == s], P.w.values[e == s], c[e == s]), 1) for s in (1, 0)]
    groups[k] = row

# ---- one day against another: how much of the difference between people is really between people
rel = {}
wv = P.w.values


def oneday(a, b):
    """Weighted agreement (intraclass correlation) of two single days, age and sex taken out."""
    out = []
    for x in (a, b):
        m = np.bincount(c, weights=wv * x, minlength=6) / np.bincount(c, weights=wv, minlength=6)
        out.append(x - m[c])
    a, b = out
    mu = (wv * (a + b)).sum() / (2 * wv.sum())
    a, b = a - mu, b - mu
    return float((wv * a * b).sum() / ((wv * (a * a + b * b)).sum() / 2))


for k, lab in NUT.items():
    if k in ("CAFF", "ALCO"):
        continue
    x = [np.log(P[f"{k}{d}"].values + 1) - (0 if k == "KCAL" else np.log(P[f"KCAL{d}"].values + 1)) for d in (1, 2)]
    rel[k.lower()] = {"label": lab + ("" if k == "KCAL" else " (per calorie)"), "icc": round(oneday(*x), 2)}
for k, (lab, _) in G.items():
    x = [np.sqrt(P[f"{k}_{d}"].values) for d in (1, 2)]
    rel[k] = {"label": lab, "icc": round(oneday(*x), 2), "food": True, "zero": round(100 * float((wv * (P["eat_" + k].values == 0)).sum() / wv.sum()), 1)}

packed.write(
    OUT,
    {"n": len(P), "source": "NHANES 2017–March 2020 pre-pandemic data, NCHS", "traits": {k: v[0] for k, v in Q.items()}, "groups": groups, "days": rel},
    ensure_ascii=False,
)
print(len(P), "adults")
for k, r in groups.items():
    print(f"{k:11} ate {r['ate'][0]:5}  " + "  ".join(f"{q} {v[0][0]}/{v[1][0]}" for q, v in r["who"].items()))
print({k: v["icc"] for k, v in rel.items()})

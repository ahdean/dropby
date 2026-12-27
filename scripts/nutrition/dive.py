#!/usr/bin/env python3
"""The food deep dives: every review, cohort study, trial and genetic study PubMed finds for each of 33 foods and diets.

    python3 scripts/nutrition/dive.py [folder for the downloads]

Searches PubMed (terms.py), keeps the abstracts in a folder (so a second run is quick), reads the effect sizes out of them
(read.py) and who took part and how (describe.py), and writes public/health/nutrition/foods/<food>.json, and index.json with
each food's counts (reviews, cohorts, trials, genetic studies, effect sizes). A list in a file is:

    reviews: [id, first author, year, title, journal, effects, design]
    cohorts: [id, first author, year, title, journal, people, years followed, effects, design]
    trials:  [id, first author, year, title, journal, people, weeks, what was measured, design, results (trial_results.py; only if it has any)]
    genes:   [id, first author, year, title, journal]
    effect:  [outcome, contrast (per amount, hl highest against lowest, cat category, rev reversed), measure, value, low, high, words]

Left out and counted (`left`): papers from China (china.py); retracted papers; animals, pregnancy, infants, workers, drugs and studies that only share a
word with the food, and plans for studies; and trials shorter than four weeks that don't count a disease.
"""

import collections
import json
import re
import sys
from multiprocessing import Pool
from pathlib import Path

import describe
import trial_results
from china import from_china
from pubmed import abstracts, search
from read import IN, NOTP, best, size, weeks, years
from terms import FOODS, REVIEWS, query, review_query

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import packed  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "public" / "health" / "nutrition" / "foods"
KINDS = [
    (
        "disease",
        r"mortality|cardiovascular (events?|disease)|infarct|stroke|cancer|adenoma|dementia|alzheimer|incidence|prevention of|fracture|remission|heart failure",
    ),
    ("bp", r"blood pressure|hypertens"),
    ("lipids", r"cholesterol|lipid|lipoprotein|\bLDL\b|triglycerid|dyslipid|lipaemi|lipemi"),
    ("glucose", r"gluc|glyc[ae]|insulin|diabet|hba1c"),
    ("weight", r"weight|obes|overweight|body composition|adipos|\bBMI\b|satiety|appetite|energy intake|\bfat mass"),
    ("vessel", r"endotheli|vascular|arterial|flow-mediated|platelet|atheroscl"),
    ("inflam", r"inflammat|oxidative|c-reactive|cytokine"),
    ("gut", r"microbio|gut|bowel|colonic|intestin|constipat"),
    ("brain", r"cognit|brain|memory|mood|depress"),
]
KINDS = [(k, re.compile(v, re.I)) for k, v in KINDS]
# A plan for a study, with no results yet.
PLAN = re.compile(r"\bprotocol\b(?! (adherence|deviation))", re.I)
# Drugs that share a food's words: nitrite drips aren't bacon, and sodium oxybate isn't salt.
DRUGS = re.compile(r"\bnitrite|oxybate|peritoneal|\bCAPD\b", re.I)


# Studies that share a word with a food: the Occluded Artery Trial (OAT), the APPLE and GRAPE studies, NUT carcinoma, pulses of steroids.
ALIKE = re.compile(
    r"\bAPPLE\b(?!S)|Apple Watch|\bGRAPE\b|\bAVOCADO\b|\bPISTACHIO\b|FRUIT-RCT|\bCITRUS, cervical|\bNUT (midline )?carcinoma|[Oo]ccluded [Aa]rter|\bOAT\b|\boat cell|opioid agonist"
    r"|infarct[- ]related|persistent total occlusion|persistent infarct|total occlusion"
)
PULSES = re.compile(
    r"peripheral pulses|vincristine|steroid|prednis|hydrocortisone|glucocorticoid|magnetic|laser|radiosurg|cardiac|perfusion|growth hormone|nephr|arter(y|ial|itis)|polyangiitis|leuk[a]?emia", re.I
)
BIRDS = re.compile(r"embryo|\bclots?\b|chicken skin|an[a]?esthesia|pinealectom", re.I)


def alike(food, title):
    if title.isupper():
        return False
    return bool(
        ALIKE.search(title)
        or (food == "legumes" and re.search(r"\bpulses?\b", title, re.I) and PULSES.search(title))
        or (food == "poultry" and BIRDS.search(title))
        or (food == "wholegrain" and "OATS" in title)
    )


def cached(path, make):
    if not path.exists():
        path.write_text(json.dumps(make()))
    return json.loads(path.read_text())


def clean(title):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", title)).strip().rstrip(".")


def others(title, abstract):
    """The countries a paper names, apart from China."""
    return [p for p in describe.where(title, abstract)[1] if p != "China"]


def head(p, r):
    return [int(p), r["au"], int(r["y"] or 0), clean(r["t"]), r["j"]]


def shown(e):
    """An effect as the app shows it: the numbers with a plain decimal point, and the words before them."""
    words = re.sub(r"\s+", " ", (e["pre"][-105:] + f"{e['v']} ({e['lo']}–{e['hi']})").strip())
    if len(e["pre"]) > 105:
        words = "…" + words[words.find(" ") + 1 :]
    return [e["out"], e["con"], e["m"], *(e[k].replace("·", ".") for k in ("v", "lo", "hi")), words]


def one(job):
    food, found, reviews, papers = job
    left = collections.Counter()

    def keep(p):
        r = papers.get(p)
        if not r:
            return False
        if from_china(r, others):
            left["china"] += 1
            return False
        if PLAN.search(r["t"]) or alike(food, r["t"]):
            left["other"] += 1
            return False
        if r["ret"]:
            left["retracted"] += 1
        elif NOTP.search(r["t"]) or (DRUGS.search(r["t"]) and not re.search(r"\bmeats?\b", r["t"], re.I)):
            left["other"] += 1
        else:
            return True
        return False

    order = lambda x: (-x[2], -x[0])
    rev = [p for p in reviews if (r := papers.get(p)) and not r["ret"] and not NOTP.search(r["t"]) and not PLAN.search(r["t"]) and IN[food](r["t"])]
    # A genetic study that the review searches found too is listed with the genetic ones.
    here = [p for p in rev if from_china(papers[p], others, review=True)]
    left["china"] += len(here)
    rev = [p for p in rev if p not in here and not alike(food, papers[p]["t"])]
    single = {p for p in rev if re.search(r"mendelian", papers[p]["t"], re.I) and not re.search(r"review|meta-?analy", papers[p]["t"], re.I)}
    rev = [p for p in rev if p not in single]
    out = {"id": food}
    out["reviews"] = sorted(
        (head(p, papers[p]) + [[shown(e) for e in best(papers[p], food)[1]], describe.review(papers[p]["t"], papers[p]["a"] or "")] for p in rev), key=order
    )
    cohorts = []
    for p in found["cohort"]:
        if p not in rev and p not in here and p not in trial_results.TRIALS_TOO and keep(p):
            r = papers[p]
            cohorts.append(head(p, r) + [size(r["a"] or ""), years(r["a"] or ""), [shown(e) for e in best(r, food)[1]], describe.cohort(r["t"], r["a"] or "")])
    out["cohorts"] = sorted(cohorts, key=order)
    trials = []
    added = trial_results.ADDED.get(food, [])
    for p in dict.fromkeys([*found["trial"], *(p for p in found["cohort"] if p in trial_results.TRIALS_TOO), *added]):
        if not keep(p):
            continue
        r = papers[p]
        lasted = weeks(r["a"] or "")
        kinds = [k for k, rx in KINDS if rx.search(r["t"])]
        results = trial_results.shown(p, food, r["a"])
        if not (lasted and lasted >= 4) and "disease" not in kinds and not results:
            left["short"] += 1
            continue
        n, lasted, about = trial_results.WHO[int(p)] if results else (size(r["a"] or ""), lasted, describe.trial(r["t"], r["a"] or ""))
        trials.append(head(p, r) + [n, lasted, kinds, about] + ([results] if results else []))
    out["trials"] = sorted(trials, key=order)
    out["genes"] = sorted((head(p, papers[p]) for p in sorted({*found["gene"], *single}) if keep(p)), key=order)
    out["left"] = {k: left[k] for k in ("china", "retracted", "other", "short")}
    out["added"] = len(added)
    return out


def main():
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/nutrition-dive")
    folder.mkdir(parents=True, exist_ok=True)
    found = cached(folder / "foods.json", lambda: {f: {k: search(query(f, k)) for k in ("cohort", "trial", "gene")} for f in FOODS})
    reviews = cached(folder / "reviews.json", lambda: {k: search(review_query(k)) for k in REVIEWS})
    review_ids = sorted({p for v in reviews.values() for p in v})
    more = {p for v in trial_results.ADDED.values() for p in v}
    want = {p for v in found.values() for k in v.values() for p in k} | set(review_ids) | more
    papers = cached(folder / "abstracts.json", lambda: abstracts(want))
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = []
    for f in FOODS:
        ids = {p for k in found[f].values() for p in k} | set(review_ids) | more
        jobs.append((f, found[f], review_ids, {p: papers[p] for p in ids if p in papers}))
    index = {}
    with Pool() as pool:
        for out in pool.imap_unordered(one, jobs):
            effects = sum(len(x[7]) for x in out["cohorts"]) + sum(len(x[5]) for x in out["reviews"])
            index[out["id"]] = [len(out[k]) for k in ("reviews", "cohorts", "trials", "genes")] + [effects]
            packed.write(OUT / f"{out['id']}.json", out, ensure_ascii=False)
            print(out["id"], {k: len(out[k]) for k in ("reviews", "cohorts", "trials", "genes")}, out["left"])
    packed.write(OUT / "index.json", {f: index[f] for f in FOODS})


if __name__ == "__main__":
    main()

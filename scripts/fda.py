"""
FDA approval for the clinical trials' treatments (the Health tab's trials, src/lib/health/fda.ts): for each drug the trials
test, whether the US Food and Drug Administration has approved it, when first, under which brand names, whether it's still
sold, and what its current label says it's for.

Where it comes from (openFDA, the FDA's open data, public domain: https://open.fda.gov/license/):
  - Drugs@FDA: every application the FDA's drug centre (CDER) has approved: brand-name drugs (NDAs), generics (ANDAs) and
    therapeutic biologics such as monoclonal antibodies (BLAs), with each product's active ingredients and marketing
    status, and each submission's date. Vaccines, blood products, cell and gene therapies (approved by CBER) and devices
    aren't in it. Drugs approved before 1982 often have no approval date on record.
  - Structured product labels (package inserts): each label's "Indications and usage" section, for the drugs above
    (streamed one part at a time, keeping only those).

Names are matched after normalising both sides (lib/health/fda.ts does the same in the app): lower case, a salt, ester or
water of hydration dropped ("sitagliptin phosphate" → "sitagliptin"), and a trial's "a + b" split into its parts.

  python3 scripts/fda.py <cache dir> public
"""
import glob, json, os, re, subprocess, sys, zipfile

CACHE, PUBLIC = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)

# Words for a drug's salt, ester or hydrate (the same molecule, sold in another form). Kept in step with lib/health/fda.ts.
SALTS = (
    "hydrochloride dihydrochloride hcl hydrobromide sodium disodium potassium dipotassium calcium magnesium zinc lithium phosphate diphosphate "
    "sulfate sulphate bisulfate maleate dimaleate mesylate dimesylate besylate besilate tosylate acetate diacetate citrate tartrate bitartrate "
    "succinate fumarate hemifumarate bromide chloride nitrate lactate gluconate trihydrate dihydrate monohydrate hemihydrate sesquihydrate "
    "hydrate anhydrous hyclate pamoate stearate medoxomil axetil pivoxil propionate dipropionate furoate valerate meglumine tromethamine "
    "olamine xinafoate malate oxalate benzoate decanoate enanthate cypionate palmitate camsylate mesilate monosodium etexilate "
    "marboxil dipivoxil proxetil mofetil cilexetil erbumine trifenatate synthetic recombinant aspartate saccharate"
).split()
SALT_RE = re.compile(r"\b(" + "|".join(SALTS) + r")\b")
NOT_DRUGS = {"placebo", "standard of care", "usual care", "standard care", "control", "best supportive care", "saline", "sham"}


def norm(name):
    """'Sitagliptin Phosphate' → 'sitagliptin'."""
    s = name.lower()
    s = re.sub(r"\(.*?\)", " ", s)
    s = re.sub(r"[®™]", "", s)
    s = SALT_RE.sub(" ", s)
    # A biologic's four-letter suffix (erenumab-aooe, adalimumab-atto): the same antibody.
    s = re.sub(r"\b([a-z]{5,})-[a-z]{4}\b", r"\1", s)
    s = re.sub(r"[^a-z0-9\- ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def parts(label):
    """A trial's treatment label, as the drugs in it (without placebo, usual care and the like)."""
    out = []
    for p in re.split(r"\s\+\s|\s(?:and|with|plus)\s|,|/", label.lower()):
        n = norm(p)
        if n and n not in NOT_DRUGS and len(n) > 2:
            out.append(n)
    return out


def curl(url, path):
    if not os.path.exists(path):
        r = subprocess.run(["curl", "-sfL", "-m", "1800", "-o", f"{path}.part", url])
        if r.returncode:
            raise SystemExit(f"couldn't get {url}")
        os.replace(f"{path}.part", path)
    return path


def trial_names():
    """Every drug name in the trials' treatments (their labels, split and normalised)."""
    names = set()
    for f in glob.glob(f"{PUBLIC}/health/trials/*.json"):
        if f.endswith("index.json"):
            continue
        for t in json.load(open(f))["trials"]:
            for e in t["e"]:
                if e.get("dr"):
                    names.update(parts(e["dr"]))
            for iv in t.get("iv", []):
                names.add(norm(iv))
    return names


def drugsfda():
    """{name: {approved, brands, status, application, combination only}} for every active ingredient in Drugs@FDA."""
    meta = json.load(open(curl("https://api.fda.gov/download.json", f"{CACHE}/openfda-download.json")))
    part = meta["results"]["drug"]["drugsfda"]["partitions"][0]["file"]
    exported = meta["results"]["drug"]["drugsfda"]["export_date"]
    with zipfile.ZipFile(curl(part, f"{CACHE}/drugsfda.json.zip")) as z:
        apps = json.load(z.open(z.namelist()[0]))["results"]
    out = {}
    for a in apps:
        number = a.get("application_number", "")
        kind = number[:3] if number[:4] != "ANDA" else "ANDA"
        dates = [s.get("submission_status_date", "") for s in a.get("submissions", []) if s.get("submission_type") == "ORIG" and s.get("submission_status") == "AP"]
        first = min((d for d in dates if d), default="")
        for p in a.get("products", []):
            ingredients = [norm(i["name"]) for i in p.get("active_ingredients", []) if i.get("name")]
            for ing in ingredients:
                d = out.setdefault(ing, {"y": "", "b": [], "s": "off", "a": "", "c": 1})
                alone = len(ingredients) == 1
                if alone:
                    d["c"] = 0
                status = (p.get("marketing_status") or "").lower()
                if "prescription" in status and (alone or d["s"] == "off"):
                    d["s"] = "rx"
                elif "counter" in status and d["s"] == "off":
                    d["s"] = "otc"
                # The first approval: the earliest original application approved (a brand or biologic before a generic).
                if first and kind in ("NDA", "BLA") and (not d["y"] or first < d["y"]):
                    d["y"], d["a"] = first, number
                elif first and not d["y"] and kind == "ANDA":
                    d["y"], d["a"] = first, number
                brand = (p.get("brand_name") or "").title()
                if alone and kind in ("NDA", "BLA") and brand and brand.lower() != ing:
                    d.setdefault("_brands", []).append((first or "99999999", brand))
    # Brands, the first approved first (the original before its biosimilars and later forms).
    for d in out.values():
        seen = []
        for _, brand in sorted(d.pop("_brands", [])):
            if brand not in seen:
                seen.append(brand)
        d["b"] = seen[:4]
    return out, exported


def labels(wanted):
    """{name: (indications, set id, date)}: the latest label of a drug on its own, for the drugs wanted."""
    meta = json.load(open(f"{CACHE}/openfda-download.json"))
    found = {}
    for i, p in enumerate(meta["results"]["drug"]["label"]["partitions"]):
        path = curl(p["file"], f"{CACHE}/label-{i}.json.zip")
        with zipfile.ZipFile(path) as z:
            results = json.load(z.open(z.namelist()[0]))["results"]
        for r in results:
            text = " ".join(r.get("indications_and_usage") or [])
            subs = (r.get("openfda") or {}).get("substance_name") or []
            if not text or len(subs) != 1:
                continue
            n = norm(subs[0])
            if n not in wanted:
                continue
            date = r.get("effective_time", "")
            if n not in found or date > found[n][2]:
                found[n] = (clean(text), r.get("set_id", ""), date)
        del results
        os.remove(path)
        print("labels part", i + 1, "of", len(meta["results"]["drug"]["label"]["partitions"]), len(found), flush=True)
    return found


def clean(text):
    """The indications section, without its heading and numbering, cut to about 360 characters at a sentence or word."""
    s = re.sub(r"^\s*(1\s*)?INDICATIONS?\s*(AND|&)\s*USAGE:?\s*", "", text, flags=re.I)
    s = re.sub(r"\(\s*[\d.,]+(?:\s*(?:and|,)\s*[\d.,]+)*\s*\)", "", s)
    s = re.sub(r"\[\s*see [^\]]*\]", "", s, flags=re.I)
    s = re.sub(r"\s+([.,;:])", r"\1", re.sub(r"\s+", " ", s)).strip()
    if len(s) <= 360:
        return s
    cut = s[:360]
    stop = cut.rfind(". ")
    return (cut[: stop + 1] if stop > 200 else cut[: cut.rfind(" ")] + "…").strip()


if __name__ == "__main__":
    names = trial_names()
    fda, exported = drugsfda()
    wanted = {n for n in names if n in fda}
    print("trial names", len(names), "in Drugs@FDA", len(wanted), flush=True)
    found = labels(wanted)
    drugs = {}
    for n in sorted(wanted):
        d = dict(fda[n])
        d["y"] = d["y"][:4]
        if not d["c"]:
            del d["c"]
        if not d["b"]:
            del d["b"]
        if n in found:
            d["i"], d["l"] = found[n][0], found[n][1]
        drugs[n] = d
    out = {
        "source": f"openFDA: Drugs@FDA and structured product labels (exported {exported}); public domain",
        "retrieved": exported,
        "drugs": drugs,
    }
    json.dump(out, open(f"{PUBLIC}/health/fda.json", "w"), separators=(",", ":"))
    print("drugs", len(drugs), "with a label", sum("i" in d for d in drugs.values()), "bytes", os.path.getsize(f"{PUBLIC}/health/fda.json"), flush=True)

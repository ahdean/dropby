#!/usr/bin/env python3
"""Checks public/health/nutrition/evidence.json against the papers themselves.

Every row holds an estimate, its interval and the words of the paper they were read from. This fetches each paper's
abstract from PubMed (and the open full text from PubMed Central for the rows that needed it) and checks that the words
are there, that the numbers are in the words, that the interval holds the estimate, and that the paper isn't retracted. The
dose curves read from abstracts are checked the same way, and every paper must have its study details.

    python3 scripts/nutrition/check.py
"""

import html, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import packed  # noqa: E402

EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
DATA = Path(__file__).resolve().parents[2] / "public" / "health" / "nutrition" / "evidence.json"


def fetch(**params) -> str:
    request = urllib.request.Request(EUTILS, data=urllib.parse.urlencode(params).encode(), headers={"User-Agent": "literature-search/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as reply:
                return reply.read().decode()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2**attempt)
    raise RuntimeError("unreachable")


def plain(text: str) -> str:
    """The text without tags or spaces, with every dash and decimal point written one way."""
    text = html.unescape(html.unescape(re.sub(r"<[^>]+>", "", text))).replace("·", ".")
    text = re.sub("[‐‑‒–−⁻]", "-", text)
    text = re.sub(r"(?<![\d.])0 (\d\d)(?!\d)", r"0.\1", text)  # PubMed drops a decimal point here and there ("0 92")
    return re.sub(r"\s+", "", re.sub(r"I\s*\(?2\)?", "I2", text)).lower()


def main() -> int:
    data = packed.read(DATA)
    rows = data["rows"]
    curves = [c for c in data["curves"] if c.get("quote")]
    pmids = sorted({r["pmid"] for r in rows + curves})
    papers = {}
    for i in range(0, len(pmids), 100):
        xml = fetch(db="pubmed", id=",".join(pmids[i : i + 100]), retmode="xml")
        for article in re.findall(r"<PubmedArticle>.*?</PubmedArticle>", xml, re.S):
            papers[re.search(r"<PMID[^>]*>(\d+)<", article)[1]] = article
        time.sleep(0.5)
    full = {}
    for pmcid in sorted({r["fulltext"] for r in rows if r.get("fulltext")}):
        full[pmcid] = plain(fetch(db="pmc", id=pmcid.removeprefix("PMC"), retmode="xml"))
        time.sleep(0.5)

    problems = []
    for r in rows:
        name = f"{r['exp']} / {r['out']} (PubMed {r['pmid']})"
        paper = papers.get(r["pmid"])
        if paper is None:
            problems.append(f"{name}: paper not found")
            continue
        if "Retracted Publication" in paper:
            problems.append(f"{name}: retracted")
        words = plain(r["quote"])
        abstract = plain(" ".join(re.findall(r"<AbstractText[^>]*>(.*?)</AbstractText>", paper, re.S)))
        if words not in (full[r["fulltext"]] if r.get("fulltext") else abstract):
            problems.append(f"{name}: words not in the paper: {r['quote'][:80]}")
        # `signed`: the paper writes the size of a fall without its minus sign
        problems += [f"{name}: {r[k]} not in the words" for k in ("v", "lo", "hi") if plain(r[k]).lstrip("-" if r.get("signed") else "") not in words]
        if not float(r["lo"]) <= float(r["v"]) <= float(r["hi"]):
            problems.append(f"{name}: estimate outside its interval")
        if not data["studies"].get(r["pmid"], {}).get("type"):
            problems.append(f"{name}: no study details")
    for c in curves:
        name = f"curve {c['name']} / {c['out']} (PubMed {c['pmid']})"
        paper = papers.get(c["pmid"], "")
        words = plain(c["quote"])
        if "Retracted Publication" in paper:
            problems.append(f"{name}: retracted")
        if words not in plain(" ".join(re.findall(r"<AbstractText[^>]*>(.*?)</AbstractText>", paper, re.S))):
            problems.append(f"{name}: words not in the paper")
        for dose, v, lo, hi in c["p"]:
            if lo and not all(plain(x) in words for x in (v, lo, hi)):
                problems.append(f"{name}: the point at {dose} isn't in the words")
    print(f"{len(rows)} numbers and {len(curves)} dose curves from {len(pmids)} papers checked; {len(problems)} problems")
    print("\n".join(problems))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())

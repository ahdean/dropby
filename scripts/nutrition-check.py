#!/usr/bin/env python3
"""Checks docs/nutrition-evidence.json against the papers themselves.

Every row holds an estimate, its interval and the words of the paper they were read from. This fetches each paper's
abstract from PubMed (and the open full text from PubMed Central for the rows that needed it) and checks that the words
are there, that the numbers are in the words, that the interval holds the estimate, and that the paper isn't retracted.

    python3 scripts/nutrition-check.py
"""
import html, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi"
DATA = Path(__file__).resolve().parent.parent / "docs" / "nutrition-evidence.json"


def fetch(**params) -> str:
    request = urllib.request.Request(EUTILS, data=urllib.parse.urlencode(params).encode(), headers={"User-Agent": "literature-search/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=60) as reply:
                return reply.read().decode()
        except OSError:
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    raise RuntimeError("unreachable")


def plain(text: str) -> str:
    """The text without tags or spaces, with every dash and decimal point written one way."""
    text = html.unescape(html.unescape(re.sub(r"<[^>]+>", "", text))).replace("·", ".")
    text = re.sub("[‐‑‒–−⁻]", "-", text)
    return re.sub(r"\s+", "", re.sub(r"I\s*\(?2\)?", "I2", text)).lower()


def main() -> int:
    data = json.loads(DATA.read_text())
    rows = data["rows"]
    pmids = sorted({r["pmid"] for r in rows})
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
        problems += [f"{name}: {r[k]} not in the words" for k in ("v", "lo", "hi") if plain(r[k]) not in words]
        if not float(r["lo"]) <= float(r["v"]) <= float(r["hi"]):
            problems.append(f"{name}: estimate outside its interval")
    print(f"{len(rows)} numbers from {len(pmids)} papers checked; {len(problems)} problems")
    print("\n".join(problems))
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())

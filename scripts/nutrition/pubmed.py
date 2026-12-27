"""PubMed searches and abstracts, through NCBI's E-utilities (the route NCBI asks programs to use)."""

import json
import re
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

from china import team

BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/"


def get(path, data):
    error = None
    for attempt in range(5):
        try:
            request = urllib.request.Request(BASE + path, data=urllib.parse.urlencode(data).encode(), headers={"User-Agent": "literature-search/1.0"})
            return urllib.request.urlopen(request, timeout=60).read()
        except OSError as e:
            error = e
            time.sleep(1.5 * (attempt + 1))
    raise error


def search(query):
    """The PubMed ids a search finds (up to 9,999)."""
    found = json.loads(get("esearch.fcgi", {"db": "pubmed", "term": query, "retmode": "json", "retmax": 9999}))["esearchresult"]
    time.sleep(0.8)
    return found["idlist"]


def text(node):
    return re.sub(r"\s+", " ", "".join(node.itertext())).strip() if node is not None else ""


def abstracts(ids):
    """{id: {t: title, a: abstract, y: year, j: journal, au: first author, ret: retracted, aff: the first author's first workplace, share: how many of
    the authors work in China, geo: MeSH places}}, 200 papers at a time."""

    def batch(chunk):
        out = {}
        for a in ET.fromstring(get("efetch.fcgi", {"db": "pubmed", "id": ",".join(chunk), "retmode": "xml"})).iter("PubmedArticle"):
            art = a.find(".//Article")
            parts = [((t.get("Label") + ": ") if t.get("Label") else "") + text(t) for t in art.findall("Abstract/AbstractText")]
            authors = [z.findtext("LastName") or z.findtext("CollectiveName") for z in art.findall("AuthorList/Author")]
            work = [[text(w) for w in z.findall("AffiliationInfo/Affiliation")] for z in art.findall("AuthorList/Author")]
            said = [w for w in work if w]
            kinds = [z.text or "" for z in art.findall("PublicationTypeList/PublicationType")]
            out[a.findtext(".//MedlineCitation/PMID")] = {
                "t": text(art.find("ArticleTitle")),
                "a": " ".join(parts),
                "y": art.findtext("Journal/JournalIssue/PubDate/Year") or (art.findtext("Journal/JournalIssue/PubDate/MedlineDate") or "")[:4],
                "j": art.findtext("Journal/ISOAbbreviation"),
                "au": authors[0] if authors else "",
                "ret": any("Retract" in k for k in kinds),
                "aff": work[0][0] if work and work[0] else "",
                "share": sum(any(team(x) for x in w) for w in said) / len(said) if said else 0,
                "geo": [m.text for m in a.iter("DescriptorName") if m.get("Type") == "Geographic"],
            }
        return out

    ids = sorted(ids)
    done = {}
    with ThreadPoolExecutor(3) as pool:
        for out in pool.map(batch, [ids[i : i + 200] for i in range(0, len(ids), 200)]):
            done.update(out)
    # PubMed has no workplace for some papers; OpenAlex has some of those.
    missing = [p for p, r in done.items() if not r["aff"]]
    for i in range(0, len(missing), 50):
        done_for = workplaces(missing[i : i + 50])
        for p, w in done_for.items():
            done[p]["aff"] = w
    return done


def workplaces(ids):
    """{id: the first author's workplace}, from OpenAlex, where it has one."""
    query = urllib.parse.urlencode({"filter": "pmid:" + "|".join(ids), "select": "ids,authorships", "per-page": 50})
    request = urllib.request.Request("https://api.openalex.org/works?" + query, headers={"User-Agent": "literature-search/1.0"})
    try:
        works = json.loads(urllib.request.urlopen(request, timeout=60).read())["results"]
    except OSError:
        return {}
    out = {}
    for w in works:
        first = (w["authorships"] or [{}])[0]
        said = "; ".join(x for x in first.get("raw_affiliation_strings", []) if "@" not in x)[:300]
        if said:
            out[w["ids"]["pmid"].split("/")[-1]] = said
    return out

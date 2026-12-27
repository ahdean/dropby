"""
The cached ClinicalTrials.gov download (scripts/trials.py) as one queryable SQLite database.

  python3 scripts/trials_db.py <cache dir from trials.py> <out.sqlite>

Two kinds of table, kept apart:

  As posted (reshaped, nothing worked out): studies, conditions, condition_mesh, arms, interventions,
  intervention_mesh, outcomes, outcome_groups, outcome_denoms, measurements, analyses, event_groups.
  Every value is the text ClinicalTrials.gov posted; number columns ("*_num") are the same text read as a number
  (left empty where it isn't one, as "NA").

  Worked out here (what the Health tab uses): study_areas (which of the tab's conditions a trial is on) and effects
  (each comparison of two groups the tab plots), each with columns saying what was posted and what was derived.

  The `notes` table lists every table, and every transformation, in words; `meta` says where and when it came from.
"""
import json, os, sqlite3, sys

CACHE, OUT = sys.argv[1], sys.argv[2]
# scripts/trials.py does the tab's own standardising; reuse it (it reads its cache folder from argv).
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.argv = [sys.argv[0], CACHE, os.path.join(CACHE, "_unused")]
import trials as T  # noqa: E402


def num(v):
    """A posted value read as a number, or None ("NA", "", "<0.001")."""
    try:
        x = float(str(v).replace(",", ""))
        return x if x == x and abs(x) != float("inf") else None
    except (TypeError, ValueError):
        return None


SCHEMA = """
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE notes (topic TEXT, name TEXT, note TEXT);

-- As posted -------------------------------------------------------------------------------------------------
CREATE TABLE studies (
  nct_id TEXT PRIMARY KEY, brief_title TEXT, acronym TEXT, overall_status TEXT,
  start_date TEXT, completion_date TEXT, results_first_posted TEXT,
  lead_sponsor TEXT, lead_sponsor_class TEXT, phases TEXT, allocation TEXT, intervention_model TEXT,
  primary_purpose TEXT, masking TEXT, enrollment TEXT, enrollment_num INTEGER, enrollment_type TEXT
);
CREATE TABLE conditions (nct_id TEXT, condition TEXT);
CREATE TABLE condition_mesh (nct_id TEXT, term TEXT, mesh_id TEXT, kind TEXT);
CREATE TABLE arms (nct_id TEXT, label TEXT, type TEXT, description TEXT, intervention_names TEXT);
CREATE TABLE interventions (nct_id TEXT, type TEXT, name TEXT, description TEXT, arm_labels TEXT, other_names TEXT);
CREATE TABLE intervention_mesh (nct_id TEXT, term TEXT, mesh_id TEXT, kind TEXT);
CREATE TABLE outcomes (
  outcome_id TEXT PRIMARY KEY, nct_id TEXT, position INTEGER, type TEXT, title TEXT, description TEXT,
  population TEXT, reporting_status TEXT, param_type TEXT, dispersion_type TEXT, unit TEXT, time_frame TEXT
);
CREATE TABLE outcome_groups (outcome_id TEXT, group_id TEXT, title TEXT, description TEXT);
CREATE TABLE outcome_denoms (outcome_id TEXT, units TEXT, group_id TEXT, value TEXT, value_num REAL);
CREATE TABLE measurements (
  outcome_id TEXT, class_title TEXT, category_title TEXT, group_id TEXT,
  value TEXT, value_num REAL, spread TEXT, spread_num REAL, lower_limit TEXT, lower_num REAL,
  upper_limit TEXT, upper_num REAL, comment TEXT
);
CREATE TABLE analyses (
  outcome_id TEXT, position INTEGER, group_ids TEXT, group_description TEXT, non_inferiority_type TEXT,
  non_inferiority_comment TEXT, p_value TEXT, p_value_comment TEXT, statistical_method TEXT, param_type TEXT,
  param_value TEXT, param_num REAL, ci_pct TEXT, ci_sides TEXT, ci_lower TEXT, ci_lower_num REAL,
  ci_upper TEXT, ci_upper_num REAL, dispersion_type TEXT, dispersion_value TEXT, estimate_comment TEXT
);
CREATE TABLE event_groups (
  nct_id TEXT, group_id TEXT, title TEXT, description TEXT,
  deaths_affected INTEGER, deaths_at_risk INTEGER, serious_affected INTEGER, serious_at_risk INTEGER,
  other_affected INTEGER, other_at_risk INTEGER
);

-- Worked out here -------------------------------------------------------------------------------------------
CREATE TABLE study_areas (nct_id TEXT, area TEXT);
CREATE TABLE effects (
  nct_id TEXT, outcome_title TEXT, outcome_list TEXT, outcome_kind TEXT, time_frame TEXT,
  treatment_group TEXT, comparison_group TEXT, treatment TEXT, comparator TEXT,
  shape TEXT,                     -- counted | measured | reported
  -- counted: people with it and people counted, each group
  t_events INTEGER, t_total INTEGER, c_events INTEGER, c_total INTEGER, counts_from TEXT,
  -- measured: each group's value, standard error and people, and the trial's own difference
  measure_kind TEXT, unit TEXT, family TEXT, family_factor_not_applied REAL, change_from_start INTEGER,
  t_value REAL, c_value REAL, t_se REAL, c_se REAL, t_n INTEGER, c_n INTEGER,
  diff REAL, diff_lo REAL, diff_hi REAL, diff_posted_reversed INTEGER, diff_level REAL, non_inferiority INTEGER,
  -- reported: the trial's own ratio
  ratio_measure TEXT, ratio REAL, ratio_lo REAL, ratio_hi REAL, ratio_level REAL, p_value TEXT
);
"""

NOTES = [
    ("source", "meta", "Every interventional study with posted results on ClinicalTrials.gov (U.S. National Library of Medicine), fetched through its API v2; see meta.retrieved. NLM asks to be credited and to say when the data was retrieved."),
    ("as posted", "studies", "One row a study: the fields fetched (identification, status, sponsor, design, enrollment), as posted. Dates are as posted (some only year-month). phases joins several with '/'. intervention_model comes from a second, smaller download of the same studies."),
    ("as posted", "conditions", "Each condition the study lists, as written by its sponsor."),
    ("as posted", "condition_mesh", "The MeSH terms ClinicalTrials.gov derived for the conditions (kind 'mesh'), and their MeSH ancestors (kind 'ancestor', from the second download)."),
    ("as posted", "arms", "Each arm (group people were assigned to): label, type (EXPERIMENTAL, PLACEBO_COMPARATOR, ...), description; intervention_names joins its interventions with ' | '."),
    ("as posted", "interventions", "Each intervention: type, name, description; arm_labels and other_names joined with ' | '."),
    ("as posted", "intervention_mesh", "The MeSH terms ClinicalTrials.gov derived for the interventions (kind 'mesh') and their ancestors (kind 'ancestor')."),
    ("as posted", "outcomes", "Each outcome measure with results: outcome_id is the study's NCT number and its position in the posted list (NCT01234567-3). type PRIMARY, SECONDARY, OTHER_PRE_SPECIFIED, POST_HOC. param_type says what the numbers are (COUNT_OF_PARTICIPANTS, MEAN, LEAST_SQUARES_MEAN, MEDIAN, NUMBER, ...); dispersion_type what the spread is."),
    ("as posted", "outcome_groups", "The groups an outcome's results are given for (OG000, ...): their titles and descriptions."),
    ("as posted", "outcome_denoms", "How many were analysed in each group (units: Participants, or eyes, lesions...)."),
    ("as posted", "measurements", "Every posted number: one row per class, category and group. value, spread, lower_limit and upper_limit are the posted text; *_num the same read as a number."),
    ("as posted", "analyses", "Each statistical analysis the trial posted for an outcome: the groups compared, the method, the estimate (param_type: Odds Ratio, Hazard Ratio, Mean Difference...), its confidence interval and p-value, and whether it tested non-inferiority. group_ids joins the groups with ','."),
    ("as posted", "event_groups", "The adverse-event groups (EG000, ...): people with any serious adverse event, any other adverse event, and deaths from any cause (the All-Cause Mortality table, required since 2017), each out of those at risk."),
    ("worked out here", "study_areas", "Which of the Health tab's 121 conditions a study is on, by its MeSH terms and their ancestors (else its written conditions) matched to each condition's terms (scripts/trials.py conditions_of). A study can be on several."),
    ("worked out here", "effects", "Each comparison of two groups the Health tab can plot (scripts/trials.py trial). shape says which: counted (people with an outcome in each group), measured (a mean or median in each group), or reported (the trial's own ratio). Only outcomes with one class and one category are used."),
    ("transformation", "groups compared", "Which group is the treatment and which the comparison is worked out from each arm's type and title: one placebo, sham or no-treatment group is the comparison for every other group; or, with two groups and one active comparator, that one; otherwise two groups 'as listed' (comparator 'unclear'). Total columns are left out. comparator is placebo (placebo or sham), none (no treatment, usual or standard care, wait list), active, or unclear."),
    ("transformation", "treatment", "What the treatment group was given: its arm's interventions by their MeSH names where they have them, else cleaned names (doses, forms and codes taken off), placebos left out; ' + ' joins several."),
    ("transformation", "outcome_kind", "death, harm, benefit or event, from words in the outcome's title."),
    ("transformation", "counted", "t_events/c_events: from COUNT_OF_PARTICIPANTS, or a NUMBER in units of participants, as posted (counts_from 'count'); or from a percentage or proportion of participants times the group's denominator, rounded (counts_from 'percentage' or 'proportion'), kept only if the rounding is within 6%. Kaplan-Meier and other estimated percentages are not turned into counts. Serious adverse events and deaths come from event_groups as posted."),
    ("transformation", "measured", "t_value/c_value: the group's posted MEAN, LEAST_SQUARES_MEAN or MEDIAN, exactly as posted, in the posted unit. t_se/c_se: worked out here from the posted spread: a standard deviation ÷ √(people), a standard error as posted, or a confidence interval's width ÷ (2 × its z); none for medians. change_from_start: 1 if the title says change, reduction, increase, improvement or 'from baseline'. family: the measure many trials share, from the title and unit (scripts/trials.py family_of). family_factor_not_applied: where a trial used another unit than the family's (HbA1c in mmol/mol, LDL or glucose in mmol/L, FEV1 in litres, weight in pounds), the factor that would convert it, for reference only: the values are not converted, and the tab charts them apart."),
    ("transformation", "trial's own difference", "diff/diff_lo/diff_hi: the trial's posted mean difference for exactly these two groups (an analysis whose param_type is a mean, least-squares mean or adjusted mean difference) and its two-sided interval, exactly as posted. diff_level: the interval's level when it was not 95% (kept as posted). diff_posted_reversed 1: the trial posted it as comparison minus treatment (its sign is the opposite of the two groups' own values' difference); kept as posted."),
    ("transformation", "reported", "ratio/ratio_lo/ratio_hi: the trial's posted odds, risk, hazard or rate ratio and interval, for two groups, as posted (ratio_level its level). Which group was the reference is not always clear from the record. The Health tab turns a non-95% interval into a 95% one on the log scale."),
    ("transformation", "rounding", "Posted values are never rounded. Standard errors worked out here are kept to 3 significant figures."),
    ("in the tab", "per-trial numbers", "Worked out in the browser (src/lib/health/trials.ts), not stored, each marked as worked out: odds ratios from the counts with Woolf's 95% interval (½ added to every cell when one is 0); risk ratios, risk differences and numbers needed to treat; mean differences from the groups' values and standard errors where the trial posted none; several doses against one comparison group combined, weighted by people. Posted ratios, differences and intervals are shown exactly as posted, at their posted level and direction; for pooling, a difference posted as comparison minus treatment is negated and an interval's level used to find its standard error."),
    ("in the tab", "pooling", "Worked out in the browser: deaths and serious side effects pooled by Mantel-Haenszel (no zero correction; Robins-Breslow-Greenland interval), with a random-effects check; measurements by random effects (REML for the between-trial spread, Hartung-Knapp-Sidik-Jonkman intervals, and a prediction interval); placebo and no-treatment comparisons pooled separately."),
]

LEFT_OUT = (
    "Trials run only in China (Hong Kong and Macau included): every site is there, or no sites are listed and the sponsor or investigator works there, or the title "
    "says its people are Chinese (scripts/trials.py from_china). Trials with sites elsewhere too are kept: their results aren't posted by country."
)

QUERIES = """-- Some queries to start with
-- Trials of a drug against placebo, with deaths in each group:
SELECT e.nct_id, s.brief_title, e.t_events, e.t_total, e.c_events, e.c_total
  FROM effects e JOIN studies s USING (nct_id)
 WHERE e.treatment = 'semaglutide' AND e.comparator = 'placebo' AND e.outcome_list = 'deaths';
-- Every posted number for one outcome:
SELECT o.title, g.title AS grp, m.value, m.spread, o.unit
  FROM outcomes o JOIN measurements m USING (outcome_id) JOIN outcome_groups g ON g.outcome_id = o.outcome_id AND g.group_id = m.group_id
 WHERE o.nct_id = 'NCT01720446';
-- How many trials posted a hazard ratio:
SELECT COUNT(DISTINCT outcome_id) FROM analyses WHERE param_type LIKE 'Hazard Ratio%';
"""


def build():
    if os.path.exists(OUT):
        os.remove(OUT)
    db = sqlite3.connect(OUT)
    db.executescript(SCHEMA)
    extra_raw = {}
    for f in sorted(os.listdir(CACHE)):
        if f.startswith("extra_"):
            for s in json.load(open(f"{CACHE}/{f}"))["studies"]:
                extra_raw[s["protocolSection"]["identificationModule"]["nctId"]] = s
    extra, china = T.load_extra(), T.from_china()
    retrieved = open(f"{CACHE}/retrieved.txt").read().strip() if os.path.exists(f"{CACHE}/retrieved.txt") else ""
    counts = {"studies": 0, "outcomes": 0, "measurements": 0, "analyses": 0, "effects": 0}
    for f in sorted(os.listdir(CACHE)):
        if not f.startswith("page_"):
            continue
        rows = {k: [] for k in ["studies", "conditions", "condition_mesh", "arms", "interventions", "intervention_mesh", "outcomes", "outcome_groups", "outcome_denoms", "measurements", "analyses", "event_groups", "study_areas", "effects"]}
        for s in json.load(open(f"{CACHE}/{f}"))["studies"]:
            if T.left_out(s, china):
                continue
            ps, rs, ds = s["protocolSection"], s.get("resultsSection", {}), s.get("derivedSection", {})
            ident, st, design = ps["identificationModule"], ps.get("statusModule", {}), ps.get("designModule", {})
            nct = ident["nctId"]
            info = design.get("designInfo", {})
            ex = extra_raw.get(nct, {})
            sp = ps.get("sponsorCollaboratorsModule", {}).get("leadSponsor", {})
            enr = design.get("enrollmentInfo", {})
            rows["studies"].append((
                nct, ident.get("briefTitle"), ident.get("acronym"), st.get("overallStatus"),
                st.get("startDateStruct", {}).get("date"), st.get("completionDateStruct", {}).get("date"), st.get("resultsFirstPostDateStruct", {}).get("date"),
                sp.get("name"), sp.get("class"), "/".join(design.get("phases") or []), info.get("allocation"),
                ex.get("protocolSection", {}).get("designModule", {}).get("designInfo", {}).get("interventionModel"),
                info.get("primaryPurpose"), info.get("maskingInfo", {}).get("masking"), str(enr.get("count", "")) or None, num(enr.get("count")), enr.get("type"),
            ))
            for c in ps.get("conditionsModule", {}).get("conditions", []):
                rows["conditions"].append((nct, c))
            cb = ds.get("conditionBrowseModule", {})
            for m in cb.get("meshes", []):
                rows["condition_mesh"].append((nct, m.get("term"), m.get("id"), "mesh"))
            for m in ex.get("derivedSection", {}).get("conditionBrowseModule", {}).get("ancestors", []):
                rows["condition_mesh"].append((nct, m.get("term"), m.get("id"), "ancestor"))
            ai = ps.get("armsInterventionsModule", {})
            for a in ai.get("armGroups", []):
                rows["arms"].append((nct, a.get("label"), a.get("type"), a.get("description"), " | ".join(a.get("interventionNames") or [])))
            for i in ai.get("interventions", []):
                rows["interventions"].append((nct, i.get("type"), i.get("name"), i.get("description"), " | ".join(i.get("armGroupLabels") or []), " | ".join(i.get("otherNames") or [])))
            ib = ds.get("interventionBrowseModule", {})
            exib = ex.get("derivedSection", {}).get("interventionBrowseModule", {})
            for m in ib.get("meshes", []) or exib.get("meshes", []):
                rows["intervention_mesh"].append((nct, m.get("term"), m.get("id"), "mesh"))
            for m in exib.get("ancestors", []):
                rows["intervention_mesh"].append((nct, m.get("term"), m.get("id"), "ancestor"))
            for pos, om in enumerate(rs.get("outcomeMeasuresModule", {}).get("outcomeMeasures", [])):
                oid = f"{nct}-{pos}"
                rows["outcomes"].append((oid, nct, pos, om.get("type"), om.get("title"), om.get("description"), om.get("populationDescription"), om.get("reportingStatus"), om.get("paramType"), om.get("dispersionType"), om.get("unitOfMeasure"), om.get("timeFrame")))
                for g in om.get("groups", []):
                    rows["outcome_groups"].append((oid, g.get("id"), g.get("title"), g.get("description")))
                for d in om.get("denoms", []):
                    for c in d.get("counts", []):
                        rows["outcome_denoms"].append((oid, d.get("units"), c.get("groupId"), c.get("value"), num(c.get("value"))))
                for cl in om.get("classes", []):
                    for cat in cl.get("categories", []):
                        for m in cat.get("measurements", []):
                            rows["measurements"].append((oid, cl.get("title"), cat.get("title"), m.get("groupId"), m.get("value"), num(m.get("value")), m.get("spread"), num(m.get("spread")), m.get("lowerLimit"), num(m.get("lowerLimit")), m.get("upperLimit"), num(m.get("upperLimit")), m.get("comment")))
                for ap, an in enumerate(om.get("analyses", [])):
                    rows["analyses"].append((oid, ap, ",".join(an.get("groupIds") or []), an.get("groupDescription"), an.get("nonInferiorityType"), an.get("nonInferiorityComment"), an.get("pValue"), an.get("pValueComment"), an.get("statisticalMethod"), an.get("paramType"), an.get("paramValue"), num(an.get("paramValue")), an.get("ciPctValue"), an.get("ciNumSides"), an.get("ciLowerLimit"), num(an.get("ciLowerLimit")), an.get("ciUpperLimit"), num(an.get("ciUpperLimit")), an.get("dispersionType"), an.get("dispersionValue"), an.get("estimateComment")))
            for g in rs.get("adverseEventsModule", {}).get("eventGroups", []):
                rows["event_groups"].append((nct, g.get("id"), g.get("title"), g.get("description"), g.get("deathsNumAffected"), g.get("deathsNumAtRisk"), g.get("seriousNumAffected"), g.get("seriousNumAtRisk"), g.get("otherNumAffected"), g.get("otherNumAtRisk")))
            # The tab's own standardising.
            t, areas = T.trial(s, extra)
            for a in areas:
                rows["study_areas"].append((nct, a))
            for e in t["e"]:
                gn = t["gn"]
                common = (nct, e["o"], {"p": "primary", "s": "secondary", "sae": "serious adverse events", "death": "deaths"}[e["k"]], e["c"], e.get("tf"), gn[e["g"][0]], gn[e["g"][1]], e["dr"], e["cmp"])
                n = e.get("n") or [None] * 4
                mv, se, nn, md = e.get("mv") or [None, None], e.get("se") or [None, None], e.get("nn") or [None, None], e.get("md") or [None, None, None]
                ci = e.get("ci") or [None, None, None]
                shape = "counted" if e.get("n") else "measured" if e.get("mv") else "reported"
                counts_from = None if shape != "counted" else ("event groups" if e["k"] in ("sae", "death") else "percentage or proportion" if e.get("np") else "count")
                rows["effects"].append((*common, shape, *n, counts_from, e.get("pt"), e.get("u"), e.get("f"), e.get("fx"), e.get("ch"), *mv, *se, *nn, *md, e.get("mdr"), e.get("mdl"), e.get("ni"), e.get("m"), e.get("v"), *ci, e.get("p")))
        for table, rs_ in rows.items():
            if rs_:
                db.executemany(f"INSERT INTO {table} VALUES ({','.join('?' * len(rs_[0]))})", rs_)
        counts["studies"] += len(rows["studies"])
        counts["outcomes"] += len(rows["outcomes"])
        counts["measurements"] += len(rows["measurements"])
        counts["analyses"] += len(rows["analyses"])
        counts["effects"] += len(rows["effects"])
        db.commit()
    for name, value in [
        ("source", "ClinicalTrials.gov (U.S. National Library of Medicine), API v2: https://clinicaltrials.gov/data-api/api"),
        ("query", T.QUERY),
        ("fields", T.FIELDS),
        ("extra fields", T.EXTRA),
        ("retrieved", retrieved),
        ("left out", LEFT_OUT),
        ("built by", "scripts/trials_db.py, from the cache of scripts/trials.py"),
        ("credit", "Data from ClinicalTrials.gov, a service of the U.S. National Library of Medicine; retrieved " + retrieved),
        ("queries", QUERIES),
    ]:
        db.execute("INSERT INTO meta VALUES (?, ?)", (name, value))
    db.executemany("INSERT INTO notes VALUES (?, ?, ?)", NOTES)
    for sql in [
        "CREATE INDEX conditions_nct ON conditions (nct_id)",
        "CREATE INDEX condition_mesh_nct ON condition_mesh (nct_id)",
        "CREATE INDEX condition_mesh_term ON condition_mesh (term)",
        "CREATE INDEX arms_nct ON arms (nct_id)",
        "CREATE INDEX interventions_nct ON interventions (nct_id)",
        "CREATE INDEX intervention_mesh_nct ON intervention_mesh (nct_id)",
        "CREATE INDEX intervention_mesh_term ON intervention_mesh (term)",
        "CREATE INDEX outcomes_nct ON outcomes (nct_id)",
        "CREATE INDEX outcome_groups_id ON outcome_groups (outcome_id)",
        "CREATE INDEX outcome_denoms_id ON outcome_denoms (outcome_id)",
        "CREATE INDEX measurements_id ON measurements (outcome_id)",
        "CREATE INDEX analyses_id ON analyses (outcome_id)",
        "CREATE INDEX event_groups_nct ON event_groups (nct_id)",
        "CREATE INDEX study_areas_nct ON study_areas (nct_id)",
        "CREATE INDEX study_areas_area ON study_areas (area)",
        "CREATE INDEX effects_nct ON effects (nct_id)",
        "CREATE INDEX effects_treatment ON effects (treatment)",
    ]:
        db.execute(sql)
    db.commit()
    db.execute("VACUUM")
    db.close()
    print("built", OUT, counts, flush=True)


if __name__ == "__main__":
    build()

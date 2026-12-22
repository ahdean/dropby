/**
 * FDA approval for the clinical trials' treatments (public/health/fda.json, made by scripts/fda.py from openFDA, the FDA's
 * open data): for each drug the trials test that's in Drugs@FDA, the year the FDA first approved it, its brand names,
 * whether it's still sold, and the start of its current label's "Indications and usage" (what it's approved for).
 *
 * Drugs@FDA covers the FDA drug centre's approvals: brand-name drugs, generics and therapeutic biologics such as monoclonal
 * antibodies. Vaccines, blood products and cell and gene therapies (approved by another centre, CBER), devices, and
 * anything that isn't a drug (surgery, exercise, therapy) aren't in it; nor are drugs still known by a code name.
 */

export interface FdaDrug {
  /** The year first approved ("" when the record has no date: most drugs approved before 1982). */
  y: string;
  /** Brand names (up to four). */
  b?: string[];
  /** Still sold: by prescription, over the counter, or no longer ("off"). */
  s: "rx" | "otc" | "off";
  /** Its first application (NDA, BLA or ANDA and number). */
  a: string;
  /** Approved only in combination with another drug. */
  c?: 1;
  /** The start of its current label's indications, and the label's DailyMed set id. */
  i?: string;
  l?: string;
}

export interface FdaData {
  source: string;
  retrieved: string;
  drugs: Record<string, FdaDrug>;
}

let fdaPromise: Promise<FdaData | null> | null = null;
export function loadFda(): Promise<FdaData | null> {
  fdaPromise ??= fetch("/health/fda.json")
    .then((r) => (r.ok ? (r.json() as Promise<FdaData>) : null))
    .catch(() => {
      fdaPromise = null;
      return null;
    });
  return fdaPromise;
}

/** Words for a drug's salt, ester or hydrate: the same medicine in another form. Kept in step with scripts/fda.py. */
const SALTS = (
  "hydrochloride dihydrochloride hcl hydrobromide sodium disodium potassium dipotassium calcium magnesium zinc lithium phosphate diphosphate " +
  "sulfate sulphate bisulfate maleate dimaleate mesylate dimesylate besylate besilate tosylate acetate diacetate citrate tartrate bitartrate " +
  "succinate fumarate hemifumarate bromide chloride nitrate lactate gluconate trihydrate dihydrate monohydrate hemihydrate sesquihydrate " +
  "hydrate anhydrous hyclate pamoate stearate medoxomil axetil pivoxil propionate dipropionate furoate valerate meglumine tromethamine " +
  "olamine xinafoate malate oxalate benzoate decanoate enanthate cypionate palmitate camsylate mesilate monosodium etexilate " +
  "marboxil dipivoxil proxetil mofetil cilexetil erbumine trifenatate synthetic recombinant aspartate saccharate"
).split(" ");
const SALT_RE = new RegExp(`\\b(${SALTS.join("|")})\\b`, "g");
const NOT_DRUGS = new Set(["placebo", "standard of care", "usual care", "standard care", "control", "best supportive care", "saline", "sham"]);

/** "Sitagliptin Phosphate" → "sitagliptin". */
export function normDrug(name: string): string {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[®™]/g, "")
    .replace(SALT_RE, " ")
    // A biologic's four-letter suffix (erenumab-aooe, adalimumab-atto): the same antibody.
    .replace(/\b([a-z]{5,})-[a-z]{4}\b/g, "$1")
    .replace(/[^a-z0-9\- ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A trial's treatment ("metformin + sitagliptin phosphate", "rivaroxaban + standard of care"), as the drugs in it. */
export function drugParts(label: string): string[] {
  return label
    .toLowerCase()
    .split(/\s\+\s|\s(?:and|with|plus)\s|,|\//)
    .map(normDrug)
    .filter((n) => n.length > 2 && !NOT_DRUGS.has(n));
}

export interface Approval {
  /** Each drug in the treatment, and its record (null: not in Drugs@FDA under that name). */
  parts: { name: string; drug: FdaDrug | null }[];
  /** Every drug in it is FDA-approved. */
  approved: boolean;
}

export function approvalOf(d: FdaData, label: string): Approval {
  const parts = drugParts(label).map((name) => ({ name, drug: d.drugs[name] ?? null }));
  return { parts, approved: parts.length > 0 && parts.every((p) => p.drug !== null) };
}

/** Its page on Drugs@FDA, and its current label on DailyMed (the National Library of Medicine's copy of the labels). */
export const drugsAtFdaUrl = (x: FdaDrug) => `https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=${x.a.replace(/^\D+/, "")}`;
export const dailyMedUrl = (x: FdaDrug) => (x.l ? `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${x.l}` : null);

/** "Approved 2014 (Keytruda)", "Approved before 1982", with whether it's still sold. */
export function approvalText(x: FdaDrug): string {
  const when = x.y ? `FDA-approved ${x.y}` : "FDA-approved (before 1982)";
  const brands = x.b?.length ? ` as ${x.b.slice(0, 2).join(", ")}` : "";
  const how = x.c ? ", only in combination" : "";
  const sold = x.s === "off" ? "; no longer sold" : x.s === "otc" ? "; over the counter" : "";
  return `${when}${brands}${how}${sold}`;
}

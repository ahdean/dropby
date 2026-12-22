/**
 * Clinical trials' results for the Health tab: every interventional study
 * with posted results on ClinicalTrials.gov, standardised by
 * scripts/trials.py into public/health/trials/ (one file a condition), and
 * the maths for showing them: odds ratios from each group's counts, their
 * confidence intervals, and pooling trials (random effects).
 *
 * All of it is trial evidence (🧪). Each trial says whether it was
 * randomised; only randomised comparisons go on the forest plots, since only
 * they show what the treatment itself does.
 */

/** Who a treatment was compared with: a placebo or sham, no treatment or usual care, another treatment, or not clear from the record. */
export type Comparator = "placebo" | "none" | "active" | "unclear";
/** Which list an outcome came from: primary, secondary, serious adverse events, or deaths (both from the adverse events every trial reports). */
export type OutcomeList = "p" | "s" | "sae" | "death";
/** What an outcome is about. */
export type OutcomeKind = "death" | "harm" | "benefit" | "event";
/** A ratio a trial's own statistical analysis reported. */
export type RatioMeasure = "OR" | "RR" | "HR" | "IRR";

export interface TrialEffect {
  /** The outcome, as the trial titled it. */
  o: string;
  k: OutcomeList;
  c: OutcomeKind;
  /** Its time frame. */
  tf?: string;
  /** The two groups (indexes into the trial's group names): the treatment, then what it was compared with. */
  g: [number, number];
  /** What the treatment group was given (MeSH names where there are any). */
  dr: string;
  cmp: Comparator;
  /** Counted: people who had it and people counted, in the treatment group then the comparison group. */
  n?: [number, number, number, number];
  /** Reported: the measure, its value, and its confidence interval [low, high, percent]. */
  m?: RatioMeasure;
  v?: number;
  ci?: [number, number, number];
  p?: string;
  /** Measured (a mean or median a group, not people counted): how (mean, least-squares mean, median), the unit, whether
   * it's a change from the start (1), each group's value (treatment, comparison), their standard errors and people
   * measured, the trial's own difference [treatment minus comparison, low, high] (95%), whether that analysis was for
   * non-inferiority, and the measure many trials share (`FAMILIES`), its values turned into the family's unit. */
  pt?: "mean" | "ls" | "median";
  u?: string;
  ch?: 0 | 1;
  mv?: [number, number];
  se?: [number, number];
  nn?: [number, number];
  md?: [number, number, number];
  ni?: 1;
  f?: string;
}

export interface Trial {
  /** Its ClinicalTrials.gov number (NCT…). */
  id: string;
  t: string;
  ac?: string;
  /** Phase ("3", "2/3", "early 1", "" if none). */
  ph: string;
  /** Randomised: 1 yes, 0 no, -1 not said (a single group). */
  r: 1 | 0 | -1;
  /** A crossover trial (each person had both, one after the other). */
  x: 0 | 1;
  /** Masking: 0 none (open), 1 single-, 2 double-, 3 triple-, 4 quadruple-blind; -1 not said. */
  mk: number;
  /** Its purpose (treatment, prevention, …). */
  pp: string;
  /** People enrolled. */
  n: number;
  /** The year it started. */
  y: number;
  sp: string;
  /** The sponsor's kind: industry, nih, fed, other… */
  sc: string;
  cd: string[];
  iv: string[];
  /** Its groups' names. */
  gn: string[];
  e: TrialEffect[];
}

export interface ConditionArea {
  id: string;
  name: string;
  group: string;
  trials: number;
  randomised: number;
  effects: number;
}

export interface TrialsIndex {
  source: string;
  /** When the records were fetched (YYYY-MM-DD). */
  retrieved: string;
  trials: number;
  randomised: number;
  withEffects: number;
  effects: number;
  inAreas: number;
  areas: ConditionArea[];
}

// --- Loading -------------------------------------------------------------------------------------------

let indexPromise: Promise<TrialsIndex | null> | null = null;
const areaFiles = new Map<string, Promise<Trial[]>>();

export function trialsIndex(): Promise<TrialsIndex | null> {
  indexPromise ??= fetch("/health/trials/index.json")
    .then((r) => (r.ok ? (r.json() as Promise<TrialsIndex>) : null))
    .catch(() => {
      indexPromise = null;
      return null;
    });
  return indexPromise;
}

/** A condition's trials (the randomised first, biggest first). */
export function trialsFor(area: string): Promise<Trial[]> {
  let p = areaFiles.get(area);
  if (!p) {
    p = fetch(`/health/trials/${area}.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ trials: Trial[] }>) : { trials: [] }))
      .then((j) => j.trials)
      .catch(() => {
        areaFiles.delete(area);
        return [];
      });
    areaFiles.set(area, p);
  }
  return p;
}

// --- The maths -------------------------------------------------------------------------------------------

/** The z for a 95% confidence interval. */
export const Z95 = 1.959964;

export interface Estimate {
  /** The estimate (a ratio: 1 means no difference) and its 95% confidence interval. */
  est: number;
  lo: number;
  hi: number;
  /** Its log and the log's variance (for pooling); undefined for a reported ratio with no interval. */
  log: number;
  variance?: number;
}

/**
 * The odds ratio from two groups' counts (a of n1 had it on the treatment, c of n2 on the comparison), with its 95%
 * confidence interval (Woolf's: the log odds ratio's standard error is √(1/a + 1/b + 1/c + 1/d)). A zero in any cell adds ½
 * to all four (Haldane–Anscombe). Null when it can't say anything: nobody, or everybody, had it in both groups.
 */
export function oddsRatio([a, n1, c, n2]: readonly [number, number, number, number]): Estimate | null {
  if (n1 <= 0 || n2 <= 0 || a < 0 || c < 0 || a > n1 || c > n2) return null;
  let [x, y, z, w] = [a, n1 - a, c, n2 - c];
  if ((x === 0 && z === 0) || (y === 0 && w === 0)) return null;
  if (x === 0 || y === 0 || z === 0 || w === 0) [x, y, z, w] = [x + 0.5, y + 0.5, z + 0.5, w + 0.5];
  const log = Math.log((x * w) / (y * z));
  const variance = 1 / x + 1 / y + 1 / z + 1 / w;
  const se = Math.sqrt(variance);
  return { est: Math.exp(log), lo: Math.exp(log - Z95 * se), hi: Math.exp(log + Z95 * se), log, variance };
}

/** The risk ratio (the share who had it on the treatment over the share on the comparison) and the risk difference (in percentage points). */
export function riskRatio([a, n1, c, n2]: readonly [number, number, number, number]): { rr: number; rd: number } | null {
  if (n1 <= 0 || n2 <= 0) return null;
  const p1 = a / n1;
  const p2 = c / n2;
  return { rr: p2 > 0 ? p1 / p2 : Infinity, rd: 100 * (p1 - p2) };
}

/** A reported ratio as an estimate (its interval, if it had one, turned back into a log variance, assuming it was symmetric on the log scale). */
export function reported(v: number, ci?: readonly [number, number, number]): Estimate {
  const log = Math.log(v);
  if (!ci) return { est: v, lo: v, hi: v, log };
  const z = ci[2] && ci[2] !== 95 ? normalQuantile(0.5 + ci[2] / 200) : Z95;
  const se = (Math.log(ci[1]) - Math.log(ci[0])) / (2 * z);
  return { est: v, lo: Math.exp(log - Z95 * se), hi: Math.exp(log + Z95 * se), log, variance: se > 0 ? se * se : undefined };
}

/** The standard normal's quantile (Acklam's approximation; good to 1e-9, plenty here). */
export function normalQuantile(p: number): number {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) return -normalQuantile(1 - p);
  const q = p - 0.5;
  const r = q * q;
  return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

/** DerSimonian–Laird random-effects pooling of values `ys` with variances `vs`: the pooled value, its standard error, τ²,
 * I² and each one's weight. */
function dersimonianLaird(ys: readonly number[], vs: readonly number[]): { mu: number; se: number; tau2: number; i2: number; weights: number[] } {
  const w = vs.map((v) => 1 / v);
  const sw = w.reduce((s, x) => s + x, 0);
  const fixed = ys.reduce((s, y, i) => s + w[i] * y, 0) / sw;
  const q = ys.reduce((s, y, i) => s + w[i] * (y - fixed) ** 2, 0);
  const df = ys.length - 1;
  const c = sw - w.reduce((s, x) => s + x * x, 0) / sw;
  const tau2 = Math.max(0, (q - df) / c);
  const wr = vs.map((v) => 1 / (v + tau2));
  const swr = wr.reduce((s, x) => s + x, 0);
  return { mu: ys.reduce((s, y, i) => s + wr[i] * y, 0) / swr, se: Math.sqrt(1 / swr), tau2, i2: q > df ? (100 * (q - df)) / q : 0, weights: wr.map((x) => x / swr) };
}

export interface Pooled extends Estimate {
  /** How many estimates went in. */
  k: number;
  /** The spread between trials beyond chance: τ² (on the log scale) and I² (the share of the variation that's real differences, 0–100). */
  tau2: number;
  i2: number;
  /** Each estimate's weight (random effects), adding up to 1, in the order given. */
  weights: number[];
}

/**
 * Pooled: the DerSimonian–Laird random-effects estimate, which lets the true effect differ from trial to trial (the usual
 * choice when trials differ in people, doses and lengths), with its 95% interval and I². Estimates with no variance are left
 * out. Null with fewer than two.
 */
export function pool(estimates: readonly Estimate[]): Pooled | null {
  const xs = estimates.map((e) => (e.variance && e.variance > 0 && Number.isFinite(e.log) ? e : null));
  const use = xs.filter((e): e is Estimate & { variance: number } => e !== null);
  if (use.length < 2) return null;
  const { mu: log, se, tau2, i2, weights: wu } = dersimonianLaird(
    use.map((e) => e.log),
    use.map((e) => e.variance),
  );
  let j = 0;
  const weights = xs.map((e) => (e ? wu[j++] : 0));
  return { est: Math.exp(log), lo: Math.exp(log - Z95 * se), hi: Math.exp(log + Z95 * se), log, variance: se * se, k: use.length, tau2, i2, weights };
}

// --- Picking rows for a plot ---------------------------------------------------------------------------------

/** What a treatment is compared against: a placebo, sham or no treatment ("inactive"), or another treatment ("active"). */
export type Against = "inactive" | "active";
export const isAgainst = (cmp: Comparator, against: Against) => (against === "inactive" ? cmp === "placebo" || cmp === "none" : cmp === "active");

export interface PlotRow {
  key: string;
  trial: Trial;
  effect: TrialEffect;
  /** The counts, the treatment groups combined if a trial compared several with the same control. */
  counts?: [number, number, number, number];
  /** How many treatment groups were combined (1 usually; more for several doses against one placebo). */
  arms: number;
  est: Estimate;
}

/**
 * Rows from randomised (not crossover) trials' comparisons with a placebo or no treatment that match, counted (so an odds
 * ratio), with any treatment groups sharing the same comparison group combined (so a placebo group isn't counted twice).
 * One row a trial (its first matching outcome: a trial lists its main outcome first), or with `each`, one an outcome.
 */
export function countedRows(trials: readonly Trial[], match: (e: TrialEffect, t: Trial) => boolean, each = false, against: Against = "inactive"): PlotRow[] {
  const rows: PlotRow[] = [];
  for (const t of trials) {
    if (t.r !== 1 || t.x) continue;
    const byControl = new Map<string, { effect: TrialEffect; counts: [number, number, number, number]; arms: number }>();
    for (const e of t.e) {
      if (!e.n || !isAgainst(e.cmp, against) || !match(e, t)) continue;
      const key = `${e.o}|${e.g[1]}`;
      const had = byControl.get(key);
      if (had) {
        had.counts = [had.counts[0] + e.n[0], had.counts[1] + e.n[1], had.counts[2], had.counts[3]];
        had.arms += 1;
      } else byControl.set(key, { effect: e, counts: [...e.n], arms: 1 });
    }
    const found = [...byControl.values()];
    for (const f of each ? found : found.slice(0, 1)) {
      const est = oddsRatio(f.counts);
      if (est) rows.push({ key: `${t.id}|${f.effect.o}|${f.effect.g[1]}`, trial: t, effect: f.effect, counts: f.counts, arms: f.arms, est });
    }
  }
  return rows;
}

/** Rows from the ratios randomised trials reported themselves (odds, risk, hazard and rate ratios) against a placebo or no treatment (or another treatment), with an interval. */
export function reportedRows(trials: readonly Trial[], match: (e: TrialEffect, t: Trial) => boolean, against: Against = "inactive"): PlotRow[] {
  const rows: PlotRow[] = [];
  for (const t of trials) {
    if (t.r !== 1 || t.x) continue;
    t.e.forEach((e, i) => {
      if (e.m && e.v && e.ci && isAgainst(e.cmp, against) && match(e, t)) rows.push({ key: `${t.id}|${e.o}|r${i}`, trial: t, effect: e, arms: 1, est: reported(e.v, e.ci) });
    });
  }
  return rows;
}

/** The treatments a condition's randomised trials compared with a placebo or no treatment (or with another treatment), most-tested
 * first: [name, trials, the year the first of them started, the year the latest started] (0 for years not given). */
export function treatments(trials: readonly Trial[], against: Against = "inactive"): [string, number, number, number][] {
  const count = new Map<string, { ids: Set<string>; first: number; last: number }>();
  for (const t of trials) {
    if (t.r !== 1) continue;
    for (const e of t.e) {
      if (isAgainst(e.cmp, against) && e.dr) {
        const c = count.get(e.dr) ?? { ids: new Set<string>(), first: 0, last: 0 };
        count.set(e.dr, c);
        c.ids.add(t.id);
        if (t.y) {
          c.first = c.first ? Math.min(c.first, t.y) : t.y;
          c.last = Math.max(c.last, t.y);
        }
      }
    }
  }
  return [...count]
    .map(([d, c]): [string, number, number, number] => [d, c.ids.size, c.first, c.last])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// --- Measured outcomes --------------------------------------------------------------------------------------

/** A measure many trials share, in one unit (scripts/trials.py family_of turns each trial's into it), and which way is better. */
export interface MeasureFamily {
  name: string;
  /** What it is, for someone new to it. */
  about: string;
  unit: string;
  better?: "lower" | "higher";
}
export const FAMILIES: Record<string, MeasureFamily> = {
  hba1c: { name: "HbA1c", about: "average blood sugar over the last 2–3 months, as the % of haemoglobin with sugar stuck to it", unit: "percentage points", better: "lower" },
  fpg: { name: "Fasting blood sugar", about: "blood sugar after a night without food", unit: "mg/dL", better: "lower" },
  sbp: { name: "Systolic blood pressure", about: "the top number: the pressure as the heart beats", unit: "mmHg", better: "lower" },
  dbp: { name: "Diastolic blood pressure", about: "the bottom number: the pressure between beats", unit: "mmHg", better: "lower" },
  weight: { name: "Body weight", about: "in kilograms (1 kg is 2.2 lb)", unit: "kg" },
  weightpct: { name: "Body weight, % change", about: "the share of their weight people lost or gained", unit: "%" },
  ldl: { name: "LDL cholesterol", about: "the cholesterol that builds up in arteries", unit: "mg/dL", better: "lower" },
  ldlpct: { name: "LDL cholesterol, % change", about: "the share of their LDL that went", unit: "%", better: "lower" },
  fev1: { name: "FEV1", about: "how much air someone can blow out in one second: the lungs' main measure", unit: "mL", better: "higher" },
  madrs: { name: "Depression score (MADRS)", about: "the Montgomery–Åsberg scale, 0 to 60; higher is more depressed", unit: "points", better: "lower" },
  hamd: { name: "Depression score (HAM-D)", about: "the Hamilton scale, 0 to 52 (17-item); higher is more depressed", unit: "points", better: "lower" },
  panss: { name: "Psychosis symptoms (PANSS)", about: "the Positive and Negative Syndrome Scale, 30 to 210; higher is more ill", unit: "points", better: "lower" },
  adascog: { name: "Memory and thinking (ADAS-Cog)", about: "the Alzheimer's Disease Assessment Scale; higher is more impaired", unit: "points", better: "lower" },
};

export interface MeasureRow {
  key: string;
  trial: Trial;
  effect: TrialEffect;
  /** Each group's value (treatment groups combined, weighted by how many were measured, if a trial had several against one
   * comparison), their people, and how many treatment groups were combined. */
  treated: number;
  compared: number;
  people: [number, number];
  arms: number;
  /** The difference (treatment minus comparison) and its 95% interval and variance, where there's one; and whether it's the
   * trial's own analysis or worked out here from the groups' standard errors. */
  diff: number;
  lo?: number;
  hi?: number;
  variance?: number;
  from: "trial" | "groups" | "none";
}

/**
 * Rows from randomised (not crossover) trials' measured main outcomes that match, one a trial, outcome and comparison group
 * (several treatment groups against one placebo combined, so the placebo group isn't counted twice).
 */
export function measuredRows(trials: readonly Trial[], match: (e: TrialEffect, t: Trial) => boolean, against: Against = "inactive"): MeasureRow[] {
  const rows: MeasureRow[] = [];
  for (const t of trials) {
    if (t.r !== 1 || t.x) continue;
    const byControl = new Map<string, TrialEffect[]>();
    for (const e of t.e) {
      if (!e.mv || !e.nn || !isAgainst(e.cmp, against) || !match(e, t)) continue;
      const key = `${e.o}|${e.g[1]}`;
      byControl.set(key, [...(byControl.get(key) ?? []), e]);
    }
    for (const [key, es] of byControl) {
      const e = es[0];
      const n = es.reduce((s, x) => s + x.nn![0], 0);
      const treated = es.reduce((s, x) => s + x.mv![0] * x.nn![0], 0) / n;
      const compared = e.mv![1];
      const row: MeasureRow = { key: `${t.id}|m|${key}`, trial: t, effect: e, treated, compared, people: [n, e.nn![1]], arms: es.length, diff: treated - compared, from: "none" };
      if (es.length === 1 && e.md) {
        const [d, lo, hi] = e.md;
        const se = (hi - lo) / (2 * Z95);
        Object.assign(row, { diff: d, lo, hi, variance: se > 0 ? se * se : undefined, from: "trial" });
      } else if (e.pt !== "median" && es.every((x) => x.se)) {
        // The combined groups' standard error: each group's, weighted as its mean is.
        const seT = Math.sqrt(es.reduce((s, x) => s + ((x.nn![0] / n) * x.se![0]) ** 2, 0));
        const se = Math.sqrt(seT ** 2 + e.se![1] ** 2);
        if (se > 0) Object.assign(row, { lo: row.diff - Z95 * se, hi: row.diff + Z95 * se, variance: se * se, from: "groups" });
      }
      rows.push(row);
    }
  }
  return rows;
}

/** Pooled mean difference (random effects, as `pool`), from the rows with an interval. Null with fewer than two. */
export function poolDifferences(rows: readonly { diff: number; variance?: number }[]): { est: number; lo: number; hi: number; k: number; i2: number; tau2: number } | null {
  const use = rows.filter((r) => r.variance && r.variance > 0 && Number.isFinite(r.diff)) as { diff: number; variance: number }[];
  if (use.length < 2) return null;
  const { mu, se, tau2, i2 } = dersimonianLaird(
    use.map((r) => r.diff),
    use.map((r) => r.variance),
  );
  return { est: mu, lo: mu - Z95 * se, hi: mu + Z95 * se, k: use.length, i2, tau2 };
}

/** "−1.2" / "0.045" / "12": a measured value to a sensible number of figures, with a real minus sign. */
export function valueText(x: number): string {
  const a = Math.abs(x);
  const t = a >= 100 ? x.toFixed(0) : a >= 10 ? x.toFixed(1) : a >= 1 ? x.toFixed(2) : a === 0 ? "0" : x.toPrecision(2);
  return t.replace("-", "−");
}

/** "1.23" / "0.045" / "12": a ratio to a sensible number of figures. */
export function ratioText(x: number): string {
  if (!Number.isFinite(x)) return "∞";
  if (x >= 10) return x.toFixed(1);
  if (x >= 0.1) return x.toFixed(2);
  return x.toPrecision(2);
}

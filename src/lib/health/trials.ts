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
import { loadPacked } from "@/lib/packed";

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
  /** Provenance: counts worked out here from a posted percentage or proportion (np); a measure posted in another unit than
   * its family's (fx: the factor that would convert it, never applied: such trials are charted apart); the trial's
   * difference posted as comparison minus treatment (mdr: kept as posted); its interval's level when not 95% (mdl: kept). */
  np?: 1;
  fx?: number;
  mdr?: 1;
  mdl?: number;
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
  /** Trials run only in China, left out (scripts/trials.py from_china). */
  leftOutChina: number;
  effects: number;
  inAreas: number;
  areas: ConditionArea[];
}

// --- Loading -------------------------------------------------------------------------------------------

let indexPromise: Promise<TrialsIndex | null> | null = null;
const areaFiles = new Map<string, Promise<Trial[]>>();

export function trialsIndex(): Promise<TrialsIndex | null> {
  indexPromise ??= loadPacked<TrialsIndex>("/health/trials/index.json").catch(() => {
    indexPromise = null;
    return null;
  });
  return indexPromise;
}

/** A condition's trials (the randomised first, biggest first). */
export function trialsFor(area: string): Promise<Trial[]> {
  let p = areaFiles.get(area);
  if (!p) {
    p = loadPacked<{ trials: Trial[] }>(`/health/trials/${area}.json`)
      .then((j) => j?.trials ?? [])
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
  /** The interval's level when it isn't 95% (a posted 90% or 99% interval, shown as posted). */
  level?: number;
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

/**
 * The risk ratio from two groups' counts (the share who had it on the treatment over the share on the comparison), with its
 * 95% interval (Katz: the log risk ratio's standard error is √(1/a − 1/n1 + 1/c − 1/n2)). A zero in either group adds ½ to
 * both groups' counts with it and 1 to their totals. Null when nobody, or everybody, had it in both groups.
 */
export function riskRatioEstimate([a, n1, c, n2]: readonly [number, number, number, number]): Estimate | null {
  if (n1 <= 0 || n2 <= 0 || a < 0 || c < 0 || a > n1 || c > n2) return null;
  if ((a === 0 && c === 0) || (a === n1 && c === n2)) return null;
  let [x, m, z, k] = [a, n1, c, n2];
  if (x === 0 || z === 0) [x, m, z, k] = [x + 0.5, m + 1, z + 0.5, k + 1];
  const log = Math.log(x / m / (z / k));
  const variance = 1 / x - 1 / m + 1 / z - 1 / k;
  const se = Math.sqrt(variance);
  return { est: Math.exp(log), lo: Math.exp(log - Z95 * se), hi: Math.exp(log + Z95 * se), log, variance };
}

/** An outcome timed to an event ("time to first…"): counts of people who had it leave out how long each was followed, so
 * only the trial's own hazard ratio describes it. */
export const isTimeToEvent = (title: string) => /\btime (to|from|until)\b|\btime-to-|\bfirst occurrence\b|\buntil (the )?first\b/i.test(title);

/** The risk ratio (the share who had it on the treatment over the share on the comparison) and the risk difference (in percentage points). */
export function riskRatio([a, n1, c, n2]: readonly [number, number, number, number]): { rr: number; rd: number } | null {
  if (n1 <= 0 || n2 <= 0) return null;
  const p1 = a / n1;
  const p2 = c / n2;
  return { rr: p2 > 0 ? p1 / p2 : Infinity, rd: 100 * (p1 - p2) };
}

/** A reported ratio as an estimate: the ratio and its interval exactly as posted (at the posted level), and the log
 * variance worked out from the interval's width and level (assuming it was symmetric on the log scale), for pooling. */
export function reported(v: number, ci?: readonly [number, number, number]): Estimate {
  const log = Math.log(v);
  if (!ci) return { est: v, lo: v, hi: v, log };
  const level = ci[2] && ci[2] !== 95 ? ci[2] : undefined;
  const z = level ? normalQuantile(0.5 + level / 200) : Z95;
  const se = (Math.log(ci[1]) - Math.log(ci[0])) / (2 * z);
  return { est: v, lo: ci[0], hi: ci[1], log, variance: se > 0 ? se * se : undefined, level };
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

/** ln Γ(z) (Lanczos). */
function lnGamma(z: number): number {
  const g = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  z -= 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < 8; i++) x += g[i] / (z + i + 1);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/** The regularised incomplete beta function I_x(a, b) (continued fraction, as in Numerical Recipes). */
function incompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  const cf = (x2: number, a2: number, b2: number) => {
    const tiny = 1e-300;
    let c = 1;
    let d = 1 - ((a2 + b2) * x2) / (a2 + 1);
    d = 1 / (Math.abs(d) < tiny ? tiny : d);
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = (m * (b2 - m) * x2) / ((a2 + m2 - 1) * (a2 + m2));
      d = 1 + aa * d;
      d = 1 / (Math.abs(d) < tiny ? tiny : d);
      c = 1 + aa / c;
      c = Math.abs(c) < tiny ? tiny : c;
      h *= d * c;
      aa = (-(a2 + m) * (a2 + b2 + m) * x2) / ((a2 + m2) * (a2 + m2 + 1));
      d = 1 + aa * d;
      d = 1 / (Math.abs(d) < tiny ? tiny : d);
      c = 1 + aa / c;
      c = Math.abs(c) < tiny ? tiny : c;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-14) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? (front * cf(x, a, b)) / a : 1 - (front * cf(1 - x, b, a)) / b;
}

/** Student's t distribution: P(T ≤ t) with `df` degrees of freedom, and its quantile. */
export function tCdf(t: number, df: number): number {
  const p = 0.5 * incompleteBeta(df / (df + t * t), df / 2, 0.5);
  return t >= 0 ? 1 - p : p;
}
export function tQuantile(p: number, df: number): number {
  if (p === 0.5) return 0;
  if (p < 0.5) return -tQuantile(1 - p, df);
  let lo = 0;
  let hi = 1;
  while (tCdf(hi, df) < p && hi < 1e7) hi *= 2;
  for (let i = 0; i < 200 && hi - lo > 1e-12 * hi; i++) {
    const mid = (lo + hi) / 2;
    if (tCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The between-trial variance τ² by restricted maximum likelihood (REML; Viechtbauer 2005's iteration, from the
 * DerSimonian–Laird value). */
export function remlTau2(ys: readonly number[], vs: readonly number[]): number {
  const w0 = vs.map((v) => 1 / v);
  const sw0 = w0.reduce((s, x) => s + x, 0);
  const fixed = ys.reduce((s, y, i) => s + w0[i] * y, 0) / sw0;
  const q = ys.reduce((s, y, i) => s + w0[i] * (y - fixed) ** 2, 0);
  let tau2 = Math.max(0, (q - (ys.length - 1)) / (sw0 - w0.reduce((s, x) => s + x * x, 0) / sw0));
  for (let it = 0; it < 500; it++) {
    const w = vs.map((v) => 1 / (v + tau2));
    const sw = w.reduce((s, x) => s + x, 0);
    const mu = ys.reduce((s, y, i) => s + w[i] * y, 0) / sw;
    const num = ys.reduce((s, y, i) => s + w[i] ** 2 * ((y - mu) ** 2 - vs[i]), 0);
    const den = w.reduce((s, x) => s + x * x, 0);
    const next = Math.max(0, num / den + 1 / sw);
    if (Math.abs(next - tau2) <= 1e-10 * Math.max(1e-6, tau2)) return next;
    tau2 = next;
  }
  return tau2;
}

export interface RandomEffects {
  /** The pooled value (on the scale given: log ratios, or differences), its 95% interval, and how it was worked out. */
  mu: number;
  lo: number;
  hi: number;
  se: number;
  tau2: number;
  i2: number;
  k: number;
  /** Where a new trial's true effect would probably fall (95%), with three trials or more. */
  pi?: [number, number];
  /** "hksj": the Hartung–Knapp–Sidik–Jonkman interval (t with k − 1 degrees of freedom, never narrower than the standard
   * one); "wald": the standard one (two trials, where HKSJ's 1 degree of freedom makes it uselessly wide). */
  method: "hksj" | "wald";
  weights: number[];
}

/**
 * Random-effects pooling as Cochrane now recommends: τ² by REML, the interval by Hartung–Knapp–Sidik–Jonkman (with the
 * ad hoc correction that keeps it from being narrower than the standard interval) when there are three trials or more,
 * and a 95% prediction interval (Higgins 2009: t with k − 2 degrees of freedom). I² is from Cochran's Q.
 */
export function randomEffects(ys: readonly number[], vs: readonly number[]): RandomEffects | null {
  const k = ys.length;
  if (k < 2) return null;
  const w0 = vs.map((v) => 1 / v);
  const sw0 = w0.reduce((s, x) => s + x, 0);
  const fixed = ys.reduce((s, y, i) => s + w0[i] * y, 0) / sw0;
  const q = ys.reduce((s, y, i) => s + w0[i] * (y - fixed) ** 2, 0);
  const tau2 = remlTau2(ys, vs);
  const w = vs.map((v) => 1 / (v + tau2));
  const sw = w.reduce((s, x) => s + x, 0);
  const mu = ys.reduce((s, y, i) => s + w[i] * y, 0) / sw;
  let se = Math.sqrt(1 / sw);
  let crit = Z95;
  let method: RandomEffects["method"] = "wald";
  if (k >= 3) {
    const qhk = ys.reduce((s, y, i) => s + w[i] * (y - mu) ** 2, 0) / (k - 1);
    se = Math.sqrt(Math.max(1, qhk) / sw);
    crit = tQuantile(0.975, k - 1);
    method = "hksj";
  }
  const pi: [number, number] | undefined =
    k >= 3
      ? (() => {
          const t = tQuantile(0.975, k - 2);
          const sp = Math.sqrt(tau2 + se * se);
          return [mu - t * sp, mu + t * sp];
        })()
      : undefined;
  return { mu, lo: mu - crit * se, hi: mu + crit * se, se, tau2, i2: q > k - 1 ? (100 * (q - (k - 1))) / q : 0, k, pi, method, weights: w.map((x) => x / sw) };
}

/**
 * The Mantel–Haenszel odds ratio of several trials' counts ([people with it, people] in the treatment then the comparison
 * group), with no correction for zeros, and its 95% interval from the Robins–Breslow–Greenland variance: the method Cochrane
 * prefers for sparse events (deaths, serious side effects) over adding ½ to empty cells, which pulls results towards 1. A
 * trial where nobody (or everybody) had it in both groups adds nothing. It's a fixed-effect method: one common effect.
 * I² is from Cochran's Q on each trial's odds ratio (½ added where a cell is 0, for that alone).
 */
export function mantelHaenszel(counts: readonly (readonly [number, number, number, number])[]): { est: number; lo: number; hi: number; k: number; none: number; i2: number } | null {
  let R = 0;
  let S = 0;
  let pr = 0;
  let mix = 0;
  let qs = 0;
  let k = 0;
  let none = 0;
  const logs: number[] = [];
  const vars: number[] = [];
  for (const [a, n1, c, n2] of counts) {
    const b = n1 - a;
    const d = n2 - c;
    const n = n1 + n2;
    if (n1 <= 0 || n2 <= 0 || a + c === 0 || b + d === 0) {
      none += 1;
      continue;
    }
    const r = (a * d) / n;
    const sv = (b * c) / n;
    const P = (a + d) / n;
    const Q = (b + c) / n;
    R += r;
    S += sv;
    pr += P * r;
    mix += P * sv + Q * r;
    qs += Q * sv;
    k += 1;
    const or = oddsRatio([a, n1, c, n2]);
    if (or?.variance) {
      logs.push(or.log);
      vars.push(or.variance);
    }
  }
  if (R <= 0 || S <= 0) return null;
  const log = Math.log(R / S);
  const se = Math.sqrt(pr / (2 * R * R) + mix / (2 * R * S) + qs / (2 * S * S));
  const w = vars.map((v) => 1 / v);
  const q = logs.reduce((s, y, i) => s + w[i] * (y - log) ** 2, 0);
  const df = logs.length - 1;
  return { est: Math.exp(log), lo: Math.exp(log - Z95 * se), hi: Math.exp(log + Z95 * se), k, none, i2: df > 0 && q > df ? (100 * (q - df)) / q : 0 };
}

export interface Pooled extends Estimate {
  /** How many estimates went in. */
  k: number;
  /** The 95% prediction interval (ratios), with three or more; how the interval was worked out. */
  pi?: [number, number];
  method: "hksj" | "wald";
  /** The spread between trials beyond chance: τ² (on the log scale) and I² (the share of the variation that's real differences, 0–100). */
  tau2: number;
  i2: number;
  /** Each estimate's weight (random effects), adding up to 1, in the order given. */
  weights: number[];
}

/**
 * Pooled ratios by random effects (`randomEffects`, on the log scale: REML, Hartung–Knapp–Sidik–Jonkman, a prediction
 * interval), which lets the true effect differ from trial to trial. Estimates with no variance are left out. Null with
 * fewer than two.
 */
export function pool(estimates: readonly Estimate[]): Pooled | null {
  const xs = estimates.map((e) => (e.variance && e.variance > 0 && Number.isFinite(e.log) ? e : null));
  const use = xs.filter((e): e is Estimate & { variance: number } => e !== null);
  const re = randomEffects(
    use.map((e) => e.log),
    use.map((e) => e.variance),
  );
  if (!re) return null;
  let j = 0;
  const weights = xs.map((e) => (e ? re.weights[j++] : 0));
  return {
    est: Math.exp(re.mu),
    lo: Math.exp(re.lo),
    hi: Math.exp(re.hi),
    log: re.mu,
    variance: re.se * re.se,
    k: re.k,
    tau2: re.tau2,
    i2: re.i2,
    weights,
    pi: re.pi ? [Math.exp(re.pi[0]), Math.exp(re.pi[1])] : undefined,
    method: re.method,
  };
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
  /** Which ratio `est` is: worked out from the counts as an odds ratio or a risk ratio, or as the trial reported it. */
  measure?: "OR" | "RR";
}

/**
 * Rows from randomised (not crossover) trials' comparisons with a placebo or no treatment that match, counted (so an odds
 * ratio), with any treatment groups sharing the same comparison group combined (so a placebo group isn't counted twice).
 * One row a trial (its first matching outcome: a trial lists its main outcome first), or with `each`, one an outcome.
 */
export function countedRows(
  trials: readonly Trial[],
  match: (e: TrialEffect, t: Trial) => boolean,
  each = false,
  against: Against = "inactive",
  /** Filled with the comparisons that can't give a ratio (nobody, or everybody, had it in both groups). */
  dropped?: PlotRow[],
  /** Odds ratios (deaths and serious side effects, rare enough that they're close to risk ratios), or risk ratios. */
  measure: "OR" | "RR" = "OR",
): PlotRow[] {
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
      const est = measure === "RR" ? riskRatioEstimate(f.counts) : oddsRatio(f.counts);
      const row = { key: `${t.id}|${f.effect.o}|${f.effect.g[1]}`, trial: t, effect: f.effect, counts: f.counts, arms: f.arms, measure };
      if (est) rows.push({ ...row, est });
      else dropped?.push({ ...row, est: { est: 1, lo: 1, hi: 1, log: 0 } });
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
  /** The difference as treatment minus comparison, its 95% interval and variance, for pooling and colouring (worked out
   * here: for a trial's own difference, its sign turned if it was posted the other way round, and its interval at 95%);
   * whether it's the trial's own analysis or worked out here from the groups' standard errors. */
  diff: number;
  lo?: number;
  hi?: number;
  variance?: number;
  from: "trial" | "groups" | "none";
  /** The trial's own difference exactly as posted: value, interval, its level, and whether it was posted as comparison
   * minus treatment. Shown as is. */
  posted?: { d: number; lo: number; hi: number; level: number; reversed: boolean };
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
        const level = e.mdl ?? 95;
        const se = (hi - lo) / (2 * (level === 95 ? Z95 : normalQuantile(0.5 + level / 200)));
        const sign = e.mdr ? -1 : 1;
        Object.assign(row, {
          diff: sign * d,
          lo: sign * d - Z95 * se,
          hi: sign * d + Z95 * se,
          variance: se > 0 ? se * se : undefined,
          from: "trial",
          posted: { d, lo, hi, level, reversed: e.mdr === 1 },
        });
        // A posted 95% interval in the treatment-minus-comparison direction is kept exactly.
        if (level === 95 && !e.mdr) Object.assign(row, { lo, hi });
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

/** Pooled mean difference by random effects (`randomEffects`: REML, Hartung–Knapp–Sidik–Jonkman, a prediction interval),
 * from the rows with an interval. Null with fewer than two. */
export function poolDifferences(rows: readonly { diff: number; variance?: number }[]): { est: number; lo: number; hi: number; k: number; i2: number; tau2: number; pi?: [number, number]; method: "hksj" | "wald" } | null {
  const use = rows.filter((r) => r.variance && r.variance > 0 && Number.isFinite(r.diff)) as { diff: number; variance: number }[];
  const re = randomEffects(
    use.map((r) => r.diff),
    use.map((r) => r.variance),
  );
  return re ? { est: re.mu, lo: re.lo, hi: re.hi, k: re.k, i2: re.i2, tau2: re.tau2, pi: re.pi, method: re.method } : null;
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

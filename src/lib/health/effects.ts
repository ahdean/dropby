/**
 * The effect measures for two groups whose risks are known, for the "What do RR, OR and HR mean?" demo
 * (components/adventure/health/EffectDemo.tsx). Nothing here is used for a real result.
 */
export interface Effects {
  /** Risk ratio: how many times as likely. */
  rr: number;
  /** Odds ratio. */
  or: number;
  /** Hazard ratio, if the gap between the groups holds steady the whole way through: ln(1 − p1) ÷ ln(1 − p0). */
  hr: number;
  /** Risk difference, from −1 to 1. */
  rd: number;
}

/** `p1` and `p0`: the share who got it in the group and in the comparison group (0 to 1, neither end included). */
export function effects(p1: number, p0: number): Effects {
  return {
    rr: p1 / p0,
    or: p1 / (1 - p1) / (p0 / (1 - p0)),
    hr: Math.log(1 - p1) / Math.log(1 - p0),
    rd: p1 - p0,
  };
}

/** The risk ratio behind an odds ratio, given the comparison group's risk. */
export const rrFromOr = (or: number, p0: number): number => or / (1 - p0 + p0 * or);

/** A risk ratio in words: "2 times as likely (100% higher)", "50% less likely", "Equally likely". */
export function riskWords(rr: number): string {
  const pct = Math.round((rr - 1) * 100);
  if (pct === 0) return "Equally likely";
  if (rr >= 1.995) return `${Number(rr.toFixed(1))} times as likely (${pct.toLocaleString("en-US")}% higher)`;
  return `${Math.abs(pct)}% ${pct > 0 ? "more" : "less"} likely`;
}

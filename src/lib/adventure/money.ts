/**
 * The adventure's money is dollars. The village's purse is kept as a whole
 * number of units of DOLLARS_PER_COIN (each reward and price in the rules is
 * in those units), and shown in dollars.
 */
export const DOLLARS_PER_COIN = 10_000;

/** A number with up to `places` decimals, without trailing zeros. */
const trim = (n: number, places: number) => String(Number(n.toFixed(places)));

/** A dollar amount, short: "$850k", "$1.25M", "$12M". */
export function dollarText(amount: number): string {
  const n = Math.round(amount);
  if (Math.abs(n) >= 1_000_000) return `$${trim(n / 1_000_000, Math.abs(n) >= 10_000_000 ? 1 : 2)}M`;
  if (Math.abs(n) >= 1000) return `$${Math.round(n / 1000)}k`;
  return `$${n}`;
}

/** The village's purse (in units) in dollars. */
export const dollars = (units: number) => dollarText(units * DOLLARS_PER_COIN);

/** How many units a dollar price takes (rounded up). */
export const unitsFor = (price: number) => Math.ceil(price / DOLLARS_PER_COIN);

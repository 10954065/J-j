/** Money is stored and calculated in minor units (pesewas for GHS) to avoid float errors. */

export function formatMoney(minor: number, currency = "GHS", locale = "en-GH"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

/** Percentage of an amount, rounded to the nearest minor unit. */
export function percentOf(minor: number, percent: number): number {
  return Math.round((minor * percent) / 100);
}

/** Basis points (1/100 of a percent) of an amount. */
export function basisPointsOf(minor: number, basisPoints: number): number {
  return Math.round((minor * basisPoints) / 10_000);
}

export function toMinor(major: number): number {
  return Math.round(major * 100);
}

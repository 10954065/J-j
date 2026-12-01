/**
 * Calendar-date helpers. Stay dates are plain `YYYY-MM-DD` strings (no time zone):
 * the property runs on Africa/Accra time, which is UTC+0 without daylight saving,
 * so UTC arithmetic is exact.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function toUtc(value: string): number {
  if (!isIsoDate(value)) throw new RangeError(`Invalid date: ${value}`);
  return Date.parse(`${value}T00:00:00Z`);
}

export function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(value: string, days: number): string {
  return fromUtcMs(toUtc(value) + days * DAY_MS);
}

/** Number of nights between check-in and check-out. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((toUtc(checkOut) - toUtc(checkIn)) / DAY_MS);
}

/** Every night of a stay: check-in inclusive, check-out exclusive. */
export function eachNight(checkIn: string, checkOut: string): string[] {
  const count = nightsBetween(checkIn, checkOut);
  return Array.from({ length: Math.max(0, count) }, (_, i) => addDays(checkIn, i));
}

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export function isoWeekday(value: string): number {
  const day = new Date(toUtc(value)).getUTCDay();
  return day === 0 ? 7 : day;
}

/** Today's date at the property. */
export function propertyToday(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Half-open range overlap: [aStart, aEnd) ∩ [bStart, bEnd). */
export function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function formatStayDate(value: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(toUtc(value)));
}

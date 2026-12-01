import type { PricingSnapshot } from "@/db/schema";
import { eachNight, isoWeekday } from "./dates";
import { BookingError } from "./errors";
import { basisPointsOf, percentOf } from "./money";

export interface RateRule {
  id: string;
  kind: "base" | "weekend" | "seasonal" | "length_of_stay";
  name: string;
  nightlyRate: number | null;
  extraGuestFee: number;
  weekdays: number[] | null;
  startDate: string | null;
  endDate: string | null;
  minNights: number | null;
  percentOff: number | null;
  priority: number;
  active: boolean;
}

export interface Charge {
  kind: "fee" | "tax";
  basis: "per_stay" | "per_night" | "per_guest_per_night" | "percent";
  name: string;
  amount: number;
  active: boolean;
}

export interface Promotion {
  code: string;
  description: string;
  percentOff: number | null;
  amountOff: number | null;
  startsOn: string | null;
  endsOn: string | null;
  minNights: number | null;
  maxRedemptions: number | null;
  redemptions: number;
  active: boolean;
}

export interface QuoteInput {
  checkIn: string;
  checkOut: string;
  guests: number;
  baseGuests: number;
  currency: string;
  depositPercent: number;
  rules: RateRule[];
  charges: Charge[];
  promotion?: Promotion | null;
  today: string;
}

export type Quote = { priced: true; snapshot: PricingSnapshot } | { priced: false; reason: string };

/** Night-rate precedence: seasonal (by priority) > weekend > base. */
function rateForNight(date: string, rules: RateRule[]): RateRule | null {
  const active = rules.filter((r) => r.active && r.nightlyRate !== null);
  const seasonal = active
    .filter((r) => r.kind === "seasonal" && r.startDate && r.endDate && date >= r.startDate && date <= r.endDate)
    .sort((a, b) => b.priority - a.priority)[0];
  if (seasonal) return seasonal;
  const weekday = isoWeekday(date);
  const weekend = active
    .filter((r) => r.kind === "weekend" && (r.weekdays ?? []).includes(weekday))
    .sort((a, b) => b.priority - a.priority)[0];
  if (weekend) return weekend;
  return active.filter((r) => r.kind === "base").sort((a, b) => b.priority - a.priority)[0] ?? null;
}

function promotionDiscount(promo: Promotion, subtotal: number, nights: number, checkIn: string, today: string): number {
  const invalid = (msg: string): never => {
    throw new BookingError("PROMOTION_INVALID", msg);
  };
  if (!promo.active) invalid("This promotion code is no longer active.");
  if (promo.startsOn && today < promo.startsOn) invalid("This promotion code is not active yet.");
  if (promo.endsOn && checkIn > promo.endsOn) invalid("This promotion code does not apply to these dates.");
  if (promo.minNights && nights < promo.minNights) invalid(`This code requires a stay of ${promo.minNights}+ nights.`);
  if (promo.maxRedemptions !== null && promo.redemptions >= promo.maxRedemptions) invalid("This promotion code has been fully redeemed.");
  if (promo.percentOff) return percentOf(subtotal, promo.percentOff);
  return Math.min(subtotal, promo.amountOff ?? 0);
}

/**
 * Prices a stay from client-configured rules. Returns `{ priced: false }` — never an invented
 * figure — when no rate covers every night, so the booking falls back to a reservation request.
 */
export function quoteStay(input: QuoteInput): Quote {
  const nights = eachNight(input.checkIn, input.checkOut);
  const extraGuests = Math.max(0, input.guests - input.baseGuests);

  const nightLines: PricingSnapshot["nights"] = [];
  for (const date of nights) {
    const rule = rateForNight(date, input.rules);
    if (!rule || rule.nightlyRate === null) {
      return { priced: false, reason: "Rates for these dates are confirmed personally by our reservations team." };
    }
    nightLines.push({ date, rate: rule.nightlyRate + extraGuests * rule.extraGuestFee, rule: rule.name });
  }
  const accommodation = nightLines.reduce((sum, n) => sum + n.rate, 0);

  const discounts: PricingSnapshot["discounts"] = [];
  const stayDiscount = input.rules
    .filter((r) => r.active && r.kind === "length_of_stay" && r.minNights && nights.length >= r.minNights && r.percentOff)
    .sort((a, b) => (b.percentOff ?? 0) - (a.percentOff ?? 0))[0];
  if (stayDiscount?.percentOff) {
    discounts.push({ name: stayDiscount.name, amount: percentOf(accommodation, stayDiscount.percentOff) });
  }
  if (input.promotion) {
    const base = accommodation - discounts.reduce((s, d) => s + d.amount, 0);
    const amount = promotionDiscount(input.promotion, base, nights.length, input.checkIn, input.today);
    if (amount > 0) discounts.push({ name: `${input.promotion.description} (${input.promotion.code.toUpperCase()})`, amount });
  }
  const discountTotal = discounts.reduce((s, d) => s + d.amount, 0);
  const net = accommodation - discountTotal;

  const amountFor = (c: Charge, base: number): number => {
    switch (c.basis) {
      case "per_stay":
        return c.amount;
      case "per_night":
        return c.amount * nights.length;
      case "per_guest_per_night":
        return c.amount * nights.length * input.guests;
      case "percent":
        return basisPointsOf(base, c.amount);
    }
  };
  const active = input.charges.filter((c) => c.active);
  const fees = active.filter((c) => c.kind === "fee").map((c) => ({ name: c.name, amount: amountFor(c, net) }));
  const taxableBase = net + fees.reduce((s, f) => s + f.amount, 0);
  const taxes = active.filter((c) => c.kind === "tax").map((c) => ({ name: c.name, amount: amountFor(c, taxableBase) }));
  const total = taxableBase + taxes.reduce((s, t) => s + t.amount, 0);

  return {
    priced: true,
    snapshot: {
      currency: input.currency,
      nights: nightLines,
      accommodation,
      fees,
      discounts,
      taxes,
      total,
      depositDue: Math.min(total, percentOf(total, input.depositPercent)),
    },
  };
}

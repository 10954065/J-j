import { describe, expect, it } from "vitest";
import { quoteStay, type Charge, type RateRule } from "@/lib/booking/pricing";
import { BookingError } from "@/lib/booking/errors";

const rule = (over: Partial<RateRule>): RateRule => ({
  id: "r",
  kind: "base",
  name: "Standard",
  nightlyRate: 100_000,
  extraGuestFee: 0,
  weekdays: null,
  startDate: null,
  endDate: null,
  minNights: null,
  percentOff: null,
  priority: 0,
  active: true,
  ...over,
});

const base = {
  baseGuests: 2,
  guests: 2,
  currency: "GHS",
  depositPercent: 50,
  charges: [] as Charge[],
  today: "2027-01-01",
};

describe("quoteStay", () => {
  it("returns unpriced (never an invented figure) when no rate is configured", () => {
    const quote = quoteStay({ ...base, checkIn: "2027-01-11", checkOut: "2027-01-13", rules: [] });
    expect(quote.priced).toBe(false);
  });

  it("sums base nightly rates for weekday stays", () => {
    const quote = quoteStay({ ...base, checkIn: "2027-01-11", checkOut: "2027-01-13", rules: [rule({})] });
    expect(quote.priced && quote.snapshot.accommodation).toBe(200_000);
  });

  it("applies weekend rates on configured weekdays", () => {
    // 2027-01-15 is a Friday, 2027-01-16 a Saturday
    const rules = [rule({}), rule({ kind: "weekend", name: "Weekend", nightlyRate: 150_000, weekdays: [5, 6] })];
    const quote = quoteStay({ ...base, checkIn: "2027-01-14", checkOut: "2027-01-17", rules });
    expect(quote.priced && quote.snapshot.nights.map((n) => n.rate)).toEqual([100_000, 150_000, 150_000]);
  });

  it("lets the highest-priority seasonal rate override weekend and base", () => {
    const rules = [
      rule({}),
      rule({ kind: "weekend", nightlyRate: 150_000, weekdays: [5, 6] }),
      rule({ kind: "seasonal", name: "Festive", nightlyRate: 200_000, startDate: "2027-12-20", endDate: "2027-12-31", priority: 1 }),
      rule({ kind: "seasonal", name: "Christmas", nightlyRate: 250_000, startDate: "2027-12-24", endDate: "2027-12-26", priority: 5 }),
    ];
    const quote = quoteStay({ ...base, checkIn: "2027-12-23", checkOut: "2027-12-25", rules });
    expect(quote.priced && quote.snapshot.nights.map((n) => n.rule)).toEqual(["Festive", "Christmas"]);
  });

  it("charges extra guests above the base occupancy", () => {
    const quote = quoteStay({ ...base, guests: 5, checkIn: "2027-01-11", checkOut: "2027-01-12", rules: [rule({ extraGuestFee: 20_000 })] });
    expect(quote.priced && quote.snapshot.accommodation).toBe(160_000);
  });

  it("returns unpriced if any single night lacks a rate", () => {
    const rules = [rule({ kind: "seasonal", nightlyRate: 100_000, startDate: "2027-01-11", endDate: "2027-01-11" })];
    expect(quoteStay({ ...base, checkIn: "2027-01-11", checkOut: "2027-01-13", rules }).priced).toBe(false);
  });

  it("applies length-of-stay discounts, fees, then taxes on the discounted base", () => {
    const rules = [rule({}), rule({ kind: "length_of_stay", name: "Weekly", nightlyRate: null, minNights: 7, percentOff: 10 })];
    const charges: Charge[] = [
      { kind: "fee", basis: "per_stay", name: "Cleaning", amount: 50_000, active: true },
      { kind: "tax", basis: "percent", name: "Levy", amount: 500, active: true }, // 5%
    ];
    const quote = quoteStay({ ...base, charges, checkIn: "2027-01-04", checkOut: "2027-01-11", rules });
    if (!quote.priced) throw new Error("expected priced");
    expect(quote.snapshot.accommodation).toBe(700_000);
    expect(quote.snapshot.discounts[0].amount).toBe(70_000);
    // (700000 - 70000 + 50000) * 1.05
    expect(quote.snapshot.total).toBe(714_000);
    expect(quote.snapshot.depositDue).toBe(357_000);
  });

  it("rejects an exhausted promotion code", () => {
    const promotion = {
      code: "SAVE", description: "Save", percentOff: 10, amountOff: null, startsOn: null, endsOn: null,
      minNights: null, maxRedemptions: 1, redemptions: 1, active: true,
    };
    expect(() => quoteStay({ ...base, promotion, checkIn: "2027-01-11", checkOut: "2027-01-12", rules: [rule({})] })).toThrow(BookingError);
  });

  it("applies a fixed-amount promotion without exceeding the subtotal", () => {
    const promotion = {
      code: "gift", description: "Gift", percentOff: null, amountOff: 500_000, startsOn: null, endsOn: null,
      minNights: null, maxRedemptions: null, redemptions: 0, active: true,
    };
    const quote = quoteStay({ ...base, promotion, checkIn: "2027-01-11", checkOut: "2027-01-12", rules: [rule({})] });
    expect(quote.priced && quote.snapshot.total).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { assertStayAllowed, roomsForParty, type StayRules } from "@/lib/booking/rules";
import { addDays, eachNight, isIsoDate, isoWeekday, nightsBetween, rangesOverlap } from "@/lib/booking/dates";

const rules: StayRules = {
  minNights: 2,
  maxNights: 14,
  maxGuests: 12,
  closedToArrival: [],
  closedToDeparture: [],
  minLeadDays: 0,
  maxAdvanceDays: 365,
};
const today = "2027-03-01";
const stay = (checkIn: string, checkOut: string, adults = 2, children = 0) => ({ checkIn, checkOut, adults, children });

describe("assertStayAllowed", () => {
  it("accepts a valid stay and returns the night count", () => {
    expect(assertStayAllowed(stay("2027-03-10", "2027-03-13"), rules, today)).toBe(3);
  });

  it.each([
    ["malformed date", stay("2027-02-30", "2027-03-02"), "INVALID_DATES"],
    ["checkout before checkin", stay("2027-03-10", "2027-03-09"), "INVALID_DATES"],
    ["same-day checkout", stay("2027-03-10", "2027-03-10"), "INVALID_DATES"],
    ["past check-in", stay("2027-02-27", "2027-03-02"), "PAST_DATE"],
    ["below minimum stay", stay("2027-03-10", "2027-03-11"), "MIN_STAY"],
    ["above maximum stay", stay("2027-03-10", "2027-03-30"), "MAX_STAY"],
    ["too far ahead", stay("2028-06-01", "2028-06-04"), "TOO_FAR_AHEAD"],
    ["too many guests", stay("2027-03-10", "2027-03-12", 10, 3), "GUESTS_EXCEEDED"],
    ["no adults", stay("2027-03-10", "2027-03-12", 0, 2), "GUESTS_INVALID"],
  ])("rejects %s", (_label, request, code) => {
    expect(() => assertStayAllowed(request, rules, today)).toThrowError(expect.objectContaining({ code }));
  });

  it("enforces closed-to-arrival weekdays", () => {
    // 2027-03-14 is a Sunday (7)
    expect(() => assertStayAllowed(stay("2027-03-14", "2027-03-16"), { ...rules, closedToArrival: [7] }, today)).toThrowError(
      expect.objectContaining({ code: "CLOSED_TO_ARRIVAL" }),
    );
  });

  it("enforces minimum lead time", () => {
    expect(() => assertStayAllowed(stay("2027-03-01", "2027-03-03"), { ...rules, minLeadDays: 1 }, today)).toThrowError(
      expect.objectContaining({ code: "PAST_DATE" }),
    );
  });
});

describe("roomsForParty", () => {
  it("opens one room per two guests, at least one, capped by inventory", () => {
    expect(roomsForParty(1, 2, 6)).toBe(1);
    expect(roomsForParty(2, 2, 6)).toBe(1);
    expect(roomsForParty(3, 2, 6)).toBe(2);
    expect(roomsForParty(12, 2, 6)).toBe(6);
    expect(roomsForParty(20, 2, 6)).toBe(6);
  });
});

describe("date helpers", () => {
  it("validates ISO dates strictly", () => {
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("27-02-01")).toBe(false);
  });

  it("enumerates nights check-in inclusive, check-out exclusive", () => {
    expect(eachNight("2027-12-30", "2028-01-02")).toEqual(["2027-12-30", "2027-12-31", "2028-01-01"]);
    expect(nightsBetween("2027-12-30", "2028-01-02")).toBe(3);
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("computes ISO weekdays and half-open overlaps", () => {
    expect(isoWeekday("2027-03-14")).toBe(7);
    expect(isoWeekday("2027-03-15")).toBe(1);
    expect(rangesOverlap("2027-03-01", "2027-03-05", "2027-03-05", "2027-03-07")).toBe(false);
    expect(rangesOverlap("2027-03-01", "2027-03-05", "2027-03-04", "2027-03-07")).toBe(true);
  });
});

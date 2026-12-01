import { addDays, isIsoDate, isoWeekday, nightsBetween } from "./dates";
import { BookingError } from "./errors";

export interface StayRules {
  minNights: number;
  maxNights: number;
  maxGuests: number;
  closedToArrival: number[];
  closedToDeparture: number[];
  minLeadDays: number;
  maxAdvanceDays: number;
}

export interface StayRequest {
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
}

const WEEKDAY_NAMES = ["", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/**
 * Validates a stay request against the option's rules. Throws a BookingError describing
 * the first violation. Pure: `today` is injected so tests are deterministic.
 */
export function assertStayAllowed(request: StayRequest, rules: StayRules, today: string): number {
  const { checkIn, checkOut, adults, children } = request;
  if (!isIsoDate(checkIn) || !isIsoDate(checkOut)) {
    throw new BookingError("INVALID_DATES", "Please choose valid check-in and check-out dates.");
  }
  const nights = nightsBetween(checkIn, checkOut);
  if (nights <= 0) {
    throw new BookingError("INVALID_DATES", "Check-out must be after check-in.");
  }
  const earliest = addDays(today, rules.minLeadDays);
  if (checkIn < earliest) {
    throw new BookingError(
      "PAST_DATE",
      rules.minLeadDays > 0
        ? `Arrivals must be booked at least ${rules.minLeadDays} day(s) in advance.`
        : "Check-in cannot be in the past.",
    );
  }
  if (checkIn > addDays(today, rules.maxAdvanceDays)) {
    throw new BookingError("TOO_FAR_AHEAD", `Reservations open ${rules.maxAdvanceDays} days ahead.`);
  }
  if (nights < rules.minNights) {
    throw new BookingError("MIN_STAY", `The minimum stay is ${rules.minNights} night(s).`);
  }
  if (nights > rules.maxNights) {
    throw new BookingError("MAX_STAY", `The maximum stay is ${rules.maxNights} nights. Please contact us for longer stays.`);
  }
  if (rules.closedToArrival.includes(isoWeekday(checkIn))) {
    throw new BookingError("CLOSED_TO_ARRIVAL", `Arrivals are not available on ${WEEKDAY_NAMES[isoWeekday(checkIn)]}s.`);
  }
  if (rules.closedToDeparture.includes(isoWeekday(checkOut))) {
    throw new BookingError("CLOSED_TO_DEPARTURE", `Departures are not available on ${WEEKDAY_NAMES[isoWeekday(checkOut)]}s.`);
  }
  if (!Number.isInteger(adults) || adults < 1 || !Number.isInteger(children) || children < 0) {
    throw new BookingError("GUESTS_INVALID", "At least one adult is required.");
  }
  if (adults + children > rules.maxGuests) {
    throw new BookingError("GUESTS_EXCEEDED", `This accommodation sleeps up to ${rules.maxGuests} guests.`);
  }
  return nights;
}

/** Rooms opened for a party: one per `guestsPerRoom` guests, within the option's unit count. */
export function roomsForParty(guests: number, guestsPerRoom: number, unitCount: number): number {
  const perRoom = Math.max(1, guestsPerRoom);
  return Math.min(unitCount, Math.max(1, Math.ceil(guests / perRoom)));
}

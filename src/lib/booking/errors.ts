export type BookingErrorCode =
  | "INVALID_DATES"
  | "PAST_DATE"
  | "TOO_FAR_AHEAD"
  | "MIN_STAY"
  | "MAX_STAY"
  | "CLOSED_TO_ARRIVAL"
  | "CLOSED_TO_DEPARTURE"
  | "GUESTS_EXCEEDED"
  | "GUESTS_INVALID"
  | "UNAVAILABLE"
  | "OPTION_NOT_FOUND"
  | "PROMOTION_INVALID"
  | "INVALID_TRANSITION"
  | "NOT_FOUND";

/** A rule violation the guest or operator can act on. Messages are safe to display. */
export class BookingError extends Error {
  constructor(
    readonly code: BookingErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export function isBookingError(error: unknown): error is BookingError {
  return error instanceof BookingError;
}

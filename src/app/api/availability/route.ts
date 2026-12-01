import { connection, type NextRequest } from "next/server";
import { db } from "@/db";
import { addDays, propertyToday } from "@/lib/booking/dates";
import { loadOptionContext, unavailableNights } from "@/lib/booking/engine";
import { isBookingError } from "@/lib/booking/errors";
import { clientIp, json, rateLimit } from "@/lib/security/request";

/** Unavailable nights for the next booking window. Advisory — the reservation path re-checks under lock. */
export async function GET(request: NextRequest): Promise<Response> {
  await connection();
  if (!(await rateLimit("availability", clientIp(request.headers), 60, 60))) return json({ error: "Too many requests" }, 429);
  const slug = request.nextUrl.searchParams.get("option");
  if (!slug || slug.length > 80) return json({ error: "Missing option" }, 400);
  try {
    const ctx = await loadOptionContext(db, { slug });
    const today = propertyToday();
    const to = addDays(today, ctx.property.maxAdvanceDays + 1);
    const nights = await unavailableNights(db, slug, today, to);
    return json({
      today,
      earliestCheckIn: addDays(today, ctx.property.minLeadDays),
      latestCheckIn: addDays(today, ctx.property.maxAdvanceDays),
      unavailable: nights,
      minNights: ctx.option.minNights,
      maxNights: ctx.option.maxNights,
      maxGuests: ctx.option.maxGuests,
      closedToArrival: ctx.option.closedToArrival,
      closedToDeparture: ctx.option.closedToDeparture,
    });
  } catch (error) {
    if (isBookingError(error)) return json({ error: error.message }, 404);
    throw error;
  }
}

import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { accommodationOptions, guests, properties, reservations } from "@/db/schema";
import { env } from "@/env";
import { sendEmail } from "./send";
import { renderStayEmail, type StayContext, type TemplateName } from "./templates";

export const STATUS_LABELS: Record<string, string> = {
  pending: "Request — awaiting confirmation",
  awaiting_payment: "On hold — awaiting payment",
  confirmed: "Confirmed",
  checked_in: "Checked in",
  checked_out: "Checked out",
  cancelled: "Cancelled",
  expired: "Expired",
  refunded: "Refunded",
};

async function stayContext(reservationId: string, accessToken?: string): Promise<{ ctx: StayContext; guestEmail: string; propertyEmail: string | null } | null> {
  const [row] = await db
    .select({ r: reservations, g: guests, o: accommodationOptions, p: properties })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .innerJoin(accommodationOptions, eq(accommodationOptions.id, reservations.optionId))
    .innerJoin(properties, eq(properties.id, accommodationOptions.propertyId))
    .where(eq(reservations.id, reservationId));
  if (!row) return null;
  const site = env().SITE_URL;
  const manageUrl = accessToken
    ? `${site}/api/bookings/${row.r.reference}/access?t=${encodeURIComponent(accessToken)}`
    : `${site}/booking/lookup?ref=${row.r.reference}`;
  return {
    guestEmail: row.g.email,
    propertyEmail: row.p.email,
    ctx: {
      reference: row.r.reference,
      guestName: row.g.firstName,
      optionName: row.o.name,
      checkIn: row.r.checkIn,
      checkOut: row.r.checkOut,
      nights: row.r.nights,
      guests: row.r.adults + row.r.children,
      rooms: row.r.roomsAllocated,
      currency: row.r.currency,
      pricing: row.r.pricing,
      amountPaid: row.r.amountPaid,
      totalAmount: row.r.totalAmount,
      statusLabel: STATUS_LABELS[row.r.status] ?? row.r.status,
      manageUrl,
      checkInTime: row.p.checkInTime,
      checkOutTime: row.p.checkOutTime,
      contact: { email: row.p.email, phone: row.p.phone, whatsapp: row.p.whatsapp },
    },
  };
}

/** Emails the guest (and, for new bookings, the operations inbox). Never throws. */
export async function notifyReservation(
  reservationId: string,
  template: Exclude<TemplateName, "admin_new_enquiry" | "admin_new_reservation">,
  options: { accessToken?: string; notifyAdmin?: boolean } = {},
): Promise<void> {
  try {
    const data = await stayContext(reservationId, options.accessToken);
    if (!data) return;
    await sendEmail({ to: data.guestEmail, template, email: renderStayEmail(template, data.ctx), reservationId, replyTo: data.propertyEmail });
    const adminTo = env().EMAIL_ADMIN_NOTIFY ?? data.propertyEmail;
    if (options.notifyAdmin && adminTo) {
      await sendEmail({ to: adminTo, template: "admin_new_reservation", email: renderStayEmail("admin_new_reservation", data.ctx), reservationId });
    }
  } catch {
    // Notification problems are recorded by sendEmail; they must never break the booking path.
  }
}

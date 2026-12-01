"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { accommodationOptions, properties, reservations } from "@/db/schema";
import { integrations } from "@/env";
import { fail, failFrom, ok, optional, parseMoney, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { createReservation, setHold, transitionReservation, type ReservationStatus } from "@/lib/booking/engine";
import { notifyReservation } from "@/lib/email/notify";
import { recordOfflinePayment } from "@/lib/payments/service";
import { getPolicyVersion } from "@/lib/policies";

const TRANSITION_EMAIL: Partial<Record<ReservationStatus, "reservation_confirmed" | "reservation_cancelled">> = {
  confirmed: "reservation_confirmed",
  cancelled: "reservation_cancelled",
};

export async function changeStatus(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("reservations.manage");
  const id = str(formData, "id");
  const to = str(formData, "to") as ReservationStatus;
  const reason = optional(formData, "reason");
  if (to === "cancelled" && !reason) return fail("Please give a reason for the cancellation.");
  try {
    await transitionReservation(db, id, to, { actorUserId: user.id, reason });
    const template = TRANSITION_EMAIL[to];
    if (template && formData.get("notify") !== "off") await notifyReservation(id, template);
    return ok(`Reservation marked ${to.replace("_", " ")}.`);
  } catch (error) {
    return failFrom(error);
  }
}

/** Sets the agreed price on a request that could not be priced automatically. */
export async function setPrice(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("reservations.manage");
  try {
    const id = str(formData, "id");
    const total = parseMoney(formData.get("total"));
    const deposit = parseMoney(formData.get("deposit"));
    if (!total) return fail("Enter the agreed total.");
    if (deposit !== null && deposit > total) return fail("The deposit cannot exceed the total.");
    const [r] = await db.select().from(reservations).where(eq(reservations.id, id));
    if (!r) return fail("Reservation not found.");
    if (!["pending", "awaiting_payment", "confirmed"].includes(r.status)) return fail("Prices can only be set on open reservations.");
    const depositDue = deposit ?? total;
    await db
      .update(reservations)
      .set({
        totalAmount: total,
        depositDue,
        pricing: { currency: r.currency, nights: [], accommodation: total, fees: [], discounts: [], taxes: [], total, depositDue },
        updatedAt: new Date(),
      })
      .where(eq(reservations.id, id));
    await audit(user, "reservation.price_set", "reservation", id, { total, deposit: depositDue });
    return ok("Price saved.");
  } catch (error) {
    return failFrom(error);
  }
}

/** Moves a priced request into the payment flow and emails the guest. */
export async function requestPayment(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("reservations.manage");
  if (!integrations.paystack()) return fail("Online payment is not configured. Record offline payments instead.");
  const id = str(formData, "id");
  const [row] = await db
    .select({ r: reservations, holdHours: properties.requestHoldHours })
    .from(reservations)
    .innerJoin(accommodationOptions, eq(accommodationOptions.id, reservations.optionId))
    .innerJoin(properties, eq(properties.id, accommodationOptions.propertyId))
    .where(eq(reservations.id, id))
    .limit(1);
  if (!row) return fail("Reservation not found.");
  if (row.r.totalAmount === null) return fail("Set a price first.");
  if (!["pending", "awaiting_payment"].includes(row.r.status)) return fail("Only open requests can be sent for payment.");
  await setHold(db, id, "awaiting_payment", new Date(Date.now() + row.holdHours * 3_600_000));
  await audit(user, "reservation.payment_requested", "reservation", id);
  await notifyReservation(id, "reservation_awaiting_payment");
  return ok(`Payment requested. Dates are held for ${row.holdHours} hours.`);
}

export async function recordPayment(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("payments.record");
  try {
    const amount = parseMoney(formData.get("amount"));
    const note = str(formData, "note");
    if (!amount) return fail("Enter the amount received.");
    if (note.length < 3) return fail("Add a note, e.g. 'MoMo transfer ref 12345'.");
    await recordOfflinePayment({ reservationId: str(formData, "id"), amount, note, userId: user.id });
    return ok("Payment recorded.");
  } catch (error) {
    return failFrom(error);
  }
}

export async function updateNotes(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("reservations.manage");
  const id = str(formData, "id");
  await db
    .update(reservations)
    .set({
      internalNotes: optional(formData, "internalNotes"),
      ...(formData.get("clearAttention") === "on" ? { needsAttention: null } : {}),
      updatedAt: new Date(),
    })
    .where(eq(reservations.id, id));
  await audit(user, "reservation.notes", "reservation", id);
  return ok("Notes saved.");
}

const manualSchema = z.object({
  optionSlug: z.string().min(1),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a check-in date"),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a check-out date"),
  adults: z.coerce.number().int().min(1),
  children: z.coerce.number().int().min(0).default(0),
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("A valid email is required"),
  phone: z.string().trim().min(7, "A phone number is required"),
  source: z.enum(["phone", "walk_in", "manual"]),
  specialRequests: z.string().trim().max(1500).optional(),
});

export async function createManualReservation(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("reservations.manage");
  const parsed = manualSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  const d = parsed.data;
  let id: string;
  try {
    const created = await createReservation(db, {
      optionSlug: d.optionSlug,
      checkIn: d.checkIn,
      checkOut: d.checkOut,
      adults: d.adults,
      children: d.children,
      guest: { firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone },
      specialRequests: d.specialRequests,
      policyVersion: await getPolicyVersion(),
      paymentsEnabled: false,
      source: d.source,
      confirmImmediately: formData.get("confirm") === "on",
      actorUserId: user.id,
    });
    id = created.id;
    if (formData.get("notifyGuest") === "on") {
      await notifyReservation(created.id, created.status === "confirmed" ? "reservation_confirmed" : "reservation_request", { accessToken: created.accessToken });
    }
  } catch (error) {
    return failFrom(error);
  }
  redirect(`/admin/reservations/${id}`);
}

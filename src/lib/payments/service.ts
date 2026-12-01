import "server-only";
import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, guests, payments, reservations } from "@/db/schema";
import { env, integrations } from "@/env";
import { BookingError, isBookingError } from "@/lib/booking/errors";
import { setHold, transitionReservation } from "@/lib/booking/engine";
import { initializeTransaction, type PaystackTransaction } from "./paystack";

export type PaymentKind = "deposit" | "full" | "balance";

/** Amount to collect for a payment kind, in minor units. */
export function amountDue(r: { totalAmount: number | null; depositDue: number | null; amountPaid: number }, kind: PaymentKind): number {
  if (r.totalAmount === null) return 0;
  const outstanding = Math.max(0, r.totalAmount - r.amountPaid);
  if (kind === "deposit") return Math.min(outstanding, Math.max(0, (r.depositDue ?? r.totalAmount) - r.amountPaid));
  return outstanding;
}

/** Creates a payment record and a Paystack hosted-checkout session. */
export async function startPayment(reservationId: string, kind: PaymentKind): Promise<{ authorizationUrl: string; reference: string }> {
  if (!integrations.paystack()) throw new BookingError("INVALID_TRANSITION", "Online payment is not available yet.");
  const [row] = await db
    .select({ reservation: reservations, email: guests.email })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .where(eq(reservations.id, reservationId));
  if (!row) throw new BookingError("NOT_FOUND", "Reservation not found.");
  const r = row.reservation;
  if (!["awaiting_payment", "pending", "confirmed"].includes(r.status)) {
    throw new BookingError("INVALID_TRANSITION", "This reservation cannot take a payment.");
  }
  const amount = amountDue(r, kind);
  if (amount <= 0) throw new BookingError("INVALID_TRANSITION", "Nothing is due on this reservation.");

  const reference = `${r.reference}-${randomBytes(4).toString("hex").toUpperCase()}`;
  await db.insert(payments).values({
    reservationId: r.id,
    provider: "paystack",
    reference,
    kind,
    status: "initialized",
    amount,
    currency: r.currency,
  });
  const { authorizationUrl } = await initializeTransaction({
    email: row.email,
    amount,
    currency: r.currency,
    reference,
    callbackUrl: `${env().SITE_URL}/api/payments/paystack/callback`,
    metadata: { reservation_reference: r.reference, payment_kind: kind },
  });
  return { authorizationUrl, reference };
}

export type ApplyOutcome =
  | { kind: "already_processed"; reservationId: string }
  | { kind: "paid"; reservationId: string; confirmed: boolean; needsAttention: boolean }
  | { kind: "not_paid"; reservationId: string; status: string }
  | { kind: "unknown_reference" };

/**
 * Applies a transaction already verified with Paystack's API. Idempotent: the payment row is
 * locked and a second delivery (webhook + callback, or retries) becomes a no-op.
 */
export async function applyVerifiedTransaction(tx: PaystackTransaction, source: "webhook" | "callback"): Promise<ApplyOutcome> {
  return db.transaction(async (t): Promise<ApplyOutcome> => {
    const [payment] = await t.select().from(payments).where(eq(payments.reference, tx.reference)).for("update");
    if (!payment) return { kind: "unknown_reference" };
    if (payment.status === "success" || payment.status === "refunded" || payment.status === "partially_refunded") {
      return { kind: "already_processed", reservationId: payment.reservationId };
    }

    const snapshot = { id: tx.id, status: tx.status, amount: tx.amount, currency: tx.currency, channel: tx.channel, gateway_response: tx.gateway_response, source };
    if (tx.status !== "success") {
      const status = tx.status === "abandoned" ? "abandoned" : tx.status === "failed" ? "failed" : payment.status;
      await t.update(payments).set({ status, providerResponse: snapshot, updatedAt: new Date() }).where(eq(payments.id, payment.id));
      return { kind: "not_paid", reservationId: payment.reservationId, status: tx.status };
    }

    // Never accept an amount or currency other than what we asked for.
    if (tx.currency !== payment.currency || tx.amount < payment.amount) {
      await t.update(payments).set({ status: "failed", providerResponse: snapshot, note: "Amount/currency mismatch", updatedAt: new Date() }).where(eq(payments.id, payment.id));
      await t.update(reservations).set({ needsAttention: `Payment ${payment.reference} amount/currency mismatch — review in Paystack.` }).where(eq(reservations.id, payment.reservationId));
      return { kind: "paid", reservationId: payment.reservationId, confirmed: false, needsAttention: true };
    }

    await t
      .update(payments)
      .set({ status: "success", paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(), channel: tx.channel, providerResponse: snapshot, updatedAt: new Date() })
      .where(eq(payments.id, payment.id));
    const [reservation] = await t
      .update(reservations)
      .set({ amountPaid: sql`${reservations.amountPaid} + ${tx.amount}`, updatedAt: new Date() })
      .where(eq(reservations.id, payment.reservationId))
      .returning();
    await t.insert(auditLogs).values({ action: "payment.success", entity: "reservation", entityId: reservation.id, details: { reference: payment.reference, amount: tx.amount, source } });

    if (reservation.status === "confirmed" || reservation.status === "checked_in") {
      return { kind: "paid", reservationId: reservation.id, confirmed: false, needsAttention: false };
    }
    try {
      await transitionReservation(t, reservation.id, "confirmed", { reason: `Payment ${payment.reference}` });
      return { kind: "paid", reservationId: reservation.id, confirmed: true, needsAttention: false };
    } catch (error) {
      if (!isBookingError(error)) throw error;
      // Paid after the hold lapsed and someone else took the dates: flag for refund, never double-book.
      await t
        .update(reservations)
        .set({ needsAttention: `Payment received after hold expired but dates are no longer available (${error.code}). Refund or rebook required.` })
        .where(eq(reservations.id, reservation.id));
      return { kind: "paid", reservationId: reservation.id, confirmed: false, needsAttention: true };
    }
  });
}

/** Moves a reservation request into the payment flow once the host has confirmed pricing. */
export async function extendPaymentHold(reservationId: string, minutes: number): Promise<void> {
  await setHold(db, reservationId, "awaiting_payment", new Date(Date.now() + minutes * 60_000));
}

export async function recordOfflinePayment(input: { reservationId: string; amount: number; note: string; userId: string }): Promise<void> {
  await db.transaction(async (t) => {
    const [r] = await t.select().from(reservations).where(eq(reservations.id, input.reservationId)).for("update");
    if (!r) throw new BookingError("NOT_FOUND", "Reservation not found.");
    await t.insert(payments).values({
      reservationId: r.id,
      provider: "offline",
      reference: `${r.reference}-OFF-${randomBytes(3).toString("hex").toUpperCase()}`,
      kind: "offline",
      status: "success",
      amount: input.amount,
      currency: r.currency,
      paidAt: new Date(),
      recordedBy: input.userId,
      note: input.note,
    });
    await t.update(reservations).set({ amountPaid: sql`${reservations.amountPaid} + ${input.amount}`, updatedAt: new Date() }).where(eq(reservations.id, r.id));
    await t.insert(auditLogs).values({ userId: input.userId, action: "payment.offline", entity: "reservation", entityId: r.id, details: { amount: input.amount, note: input.note } });
  });
}

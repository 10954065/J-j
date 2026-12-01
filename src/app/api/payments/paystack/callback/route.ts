import { eq } from "drizzle-orm";
import { connection, type NextRequest } from "next/server";
import { db } from "@/db";
import { payments, reservations } from "@/db/schema";
import { notifyReservation } from "@/lib/email/notify";
import { verifyTransaction } from "@/lib/payments/paystack";
import { applyVerifiedTransaction } from "@/lib/payments/service";

/**
 * Where Paystack returns the guest after checkout. The redirect itself proves nothing:
 * we verify the transaction server-side before showing any outcome.
 */
export async function GET(request: NextRequest): Promise<Response> {
  await connection();
  const reference = request.nextUrl.searchParams.get("reference") ?? request.nextUrl.searchParams.get("trxref");
  const home = new URL("/", request.url);
  if (!reference || reference.length > 100) return Response.redirect(home, 303);

  const [row] = await db
    .select({ bookingRef: reservations.reference })
    .from(payments)
    .innerJoin(reservations, eq(reservations.id, payments.reservationId))
    .where(eq(payments.reference, reference));
  if (!row) return Response.redirect(home, 303);

  const target = new URL(`/booking/${row.bookingRef}`, request.url);
  try {
    const verified = await verifyTransaction(reference);
    const outcome = await applyVerifiedTransaction(verified, "callback");
    if (outcome.kind === "paid") {
      await notifyReservation(outcome.reservationId, outcome.confirmed ? "reservation_confirmed" : "payment_received");
      target.searchParams.set("payment", "success");
    } else if (outcome.kind === "already_processed") {
      target.searchParams.set("payment", "success");
    } else if (outcome.kind === "not_paid") {
      const failed = outcome.status === "failed" || outcome.status === "abandoned";
      if (failed) await notifyReservation(outcome.reservationId, "payment_failed");
      target.searchParams.set("payment", failed ? "failed" : "pending");
    }
  } catch {
    // Verification unavailable right now — the webhook will settle it; tell the guest it is pending.
    target.searchParams.set("payment", "pending");
  }
  return Response.redirect(target, 303);
}

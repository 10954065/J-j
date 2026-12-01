import { connection } from "next/server";
import { db } from "@/db";
import { integrations } from "@/env";
import { grantBookingAccess } from "@/lib/booking/access";
import { createReservation } from "@/lib/booking/engine";
import { isBookingError } from "@/lib/booking/errors";
import { firstIssue, reservationSchema } from "@/lib/booking/schemas";
import { notifyReservation } from "@/lib/email/notify";
import { PaystackError } from "@/lib/payments/paystack";
import { startPayment } from "@/lib/payments/service";
import { getPolicyVersion } from "@/lib/policies";
import { clientIp, isSameOrigin, json, rateLimit } from "@/lib/security/request";

export async function POST(request: Request): Promise<Response> {
  await connection();
  if (!isSameOrigin(request)) return json({ error: "Forbidden" }, 403);
  const ip = clientIp(request.headers);
  if (!(await rateLimit("reservation", ip, 6, 600))) {
    return json({ error: "Too many reservation attempts. Please wait a few minutes or contact us directly." }, 429);
  }
  const parsed = reservationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  const body = parsed.data;

  let created;
  try {
    created = await createReservation(db, {
      ...body,
      policyVersion: await getPolicyVersion(),
      paymentsEnabled: integrations.paystack(),
      source: "direct",
    });
  } catch (error) {
    if (isBookingError(error)) return json({ error: error.message, code: error.code }, 409);
    throw error;
  }

  await grantBookingAccess(created.reference);
  const bookingUrl = `/booking/${created.reference}`;

  if (created.status !== "awaiting_payment") {
    await notifyReservation(created.id, "reservation_request", { accessToken: created.accessToken, notifyAdmin: true });
    return json({ reference: created.reference, status: created.status, redirect: bookingUrl });
  }

  await notifyReservation(created.id, "reservation_awaiting_payment", { accessToken: created.accessToken, notifyAdmin: true });
  try {
    const payment = await startPayment(created.id, created.depositDue === created.totalAmount ? "full" : "deposit");
    return json({ reference: created.reference, status: created.status, redirect: payment.authorizationUrl });
  } catch (error) {
    // The hold stands; the guest can retry payment from the booking page.
    if (error instanceof PaystackError || isBookingError(error)) {
      return json({ reference: created.reference, status: created.status, redirect: `${bookingUrl}?payment=retry` });
    }
    throw error;
  }
}

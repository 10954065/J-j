import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { webhookEvents } from "@/db/schema";
import { integrations } from "@/env";
import { notifyReservation } from "@/lib/email/notify";
import { isValidWebhookSignature, verifyTransaction } from "@/lib/payments/paystack";
import { applyVerifiedTransaction } from "@/lib/payments/service";

/**
 * Paystack webhook. Security: HMAC signature on the raw body, then the transaction is
 * re-verified through the API (the payload itself is never trusted). Idempotency: each event
 * is recorded once in webhook_events; processing is also idempotent at the payment row.
 */
export async function POST(request: Request): Promise<Response> {
  await connection();
  if (!integrations.paystack()) return new Response("Payments not configured", { status: 503 });
  const raw = await request.text();
  if (!isValidWebhookSignature(raw, request.headers.get("x-paystack-signature"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let event: { event?: string; data?: { reference?: string; id?: number } };
  try {
    event = JSON.parse(raw);
  } catch {
    return new Response("Bad payload", { status: 400 });
  }
  const eventId = createHash("sha256").update(`${event.event}:${event.data?.id ?? ""}:${event.data?.reference ?? ""}`).digest("hex");
  const inserted = await db
    .insert(webhookEvents)
    .values({ id: eventId, provider: "paystack", event: event.event ?? "unknown" })
    .onConflictDoNothing()
    .returning({ id: webhookEvents.id });
  if (inserted.length === 0) {
    const [existing] = await db.select().from(webhookEvents).where(eq(webhookEvents.id, eventId));
    if (existing?.processedAt) return new Response("Already processed", { status: 200 });
  }

  try {
    if (event.event === "charge.success" && event.data?.reference) {
      const verified = await verifyTransaction(event.data.reference);
      const outcome = await applyVerifiedTransaction(verified, "webhook");
      if (outcome.kind === "paid") {
        await notifyReservation(outcome.reservationId, outcome.confirmed ? "reservation_confirmed" : "payment_received");
      }
    }
    await db.update(webhookEvents).set({ processedAt: new Date(), error: null }).where(eq(webhookEvents.id, eventId));
    return new Response("OK", { status: 200 });
  } catch (error) {
    await db
      .update(webhookEvents)
      .set({ error: error instanceof Error ? error.message.slice(0, 500) : "Unknown error" })
      .where(eq(webhookEvents.id, eventId));
    // Non-2xx asks Paystack to retry later.
    return new Response("Processing failed", { status: 500 });
  }
}

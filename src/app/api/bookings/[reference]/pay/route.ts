import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { reservations } from "@/db/schema";
import { hasBookingAccess } from "@/lib/booking/access";
import { isBookingError } from "@/lib/booking/errors";
import { PaystackError } from "@/lib/payments/paystack";
import { startPayment } from "@/lib/payments/service";
import { clientIp, isSameOrigin, json, rateLimit } from "@/lib/security/request";

const bodySchema = z.object({ kind: z.enum(["deposit", "full", "balance"]) });

/** Starts (or retries) an online payment for a reservation the visitor has access to. */
export async function POST(request: Request, ctx: RouteContext<"/api/bookings/[reference]/pay">): Promise<Response> {
  await connection();
  if (!isSameOrigin(request)) return json({ error: "Forbidden" }, 403);
  if (!(await rateLimit("pay", clientIp(request.headers), 10, 600))) return json({ error: "Too many attempts. Please wait a few minutes." }, 429);
  const { reference } = await ctx.params;
  if (!(await hasBookingAccess(reference))) return json({ error: "Please open this booking from your confirmation email." }, 403);
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "Invalid payment type" }, 400);

  const [reservation] = await db.select({ id: reservations.id }).from(reservations).where(eq(reservations.reference, reference));
  if (!reservation) return json({ error: "Reservation not found" }, 404);
  try {
    const { authorizationUrl } = await startPayment(reservation.id, parsed.data.kind);
    return json({ redirect: authorizationUrl });
  } catch (error) {
    if (isBookingError(error) || error instanceof PaystackError) return json({ error: error.message }, 409);
    throw error;
  }
}

import { connection } from "next/server";
import { db } from "@/db";
import { integrations } from "@/env";
import { checkStay } from "@/lib/booking/engine";
import { isBookingError } from "@/lib/booking/errors";
import { firstIssue, staySchema } from "@/lib/booking/schemas";
import { clientIp, isSameOrigin, json, rateLimit } from "@/lib/security/request";

export async function POST(request: Request): Promise<Response> {
  await connection();
  if (!isSameOrigin(request)) return json({ error: "Forbidden" }, 403);
  if (!(await rateLimit("quote", clientIp(request.headers), 40, 60))) return json({ error: "Too many requests — please wait a moment." }, 429);
  const parsed = staySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: firstIssue(parsed.error) }, 400);
  try {
    const result = await checkStay(db, parsed.data);
    return json({
      available: result.available,
      message: result.message,
      nights: result.nights,
      rooms: result.rooms,
      quote: result.quote,
      onlinePayment: integrations.paystack(),
    });
  } catch (error) {
    if (isBookingError(error)) return json({ available: false, code: error.code, message: error.message });
    throw error;
  }
}

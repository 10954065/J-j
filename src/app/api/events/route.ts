import { connection } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { analyticsEvents } from "@/db/schema";
import { clientIp, rateLimit } from "@/lib/security/request";

const EVENT_NAMES = [
  "booking_search",
  "availability_check",
  "reservation_start",
  "reservation_complete",
  "payment_start",
  "whatsapp_click",
  "contact_submit",
  "accommodation_view",
] as const;

const schema = z.object({
  name: z.enum(EVENT_NAMES),
  path: z.string().max(200).optional(),
  props: z.record(z.string().max(40), z.union([z.string().max(80), z.number(), z.boolean()])).optional(),
});

/** Cookieless conversion counter. Stores no IP, no user agent, no identifiers. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  if (!(await rateLimit("events", clientIp(request.headers), 120, 60))) return new Response(null, { status: 204 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 204 });
  const props = Object.fromEntries(Object.entries(parsed.data.props ?? {}).slice(0, 10));
  await db.insert(analyticsEvents).values({ name: parsed.data.name, path: parsed.data.path, props });
  return new Response(null, { status: 204 });
}

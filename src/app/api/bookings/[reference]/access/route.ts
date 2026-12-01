import { eq } from "drizzle-orm";
import { connection, type NextRequest } from "next/server";
import { db } from "@/db";
import { reservations } from "@/db/schema";
import { grantBookingAccess, tokenMatches } from "@/lib/booking/access";
import { clientIp, rateLimit } from "@/lib/security/request";

/** Exchanges an emailed access token for a device cookie, then redirects to a token-free URL. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/bookings/[reference]/access">): Promise<Response> {
  await connection();
  const { reference } = await ctx.params;
  const lookup = new URL(`/booking/lookup?ref=${encodeURIComponent(reference)}`, request.url);
  if (!(await rateLimit("access", clientIp(request.headers), 30, 600))) return Response.redirect(lookup, 303);

  const token = request.nextUrl.searchParams.get("t");
  const [row] = await db.select({ hash: reservations.accessTokenHash }).from(reservations).where(eq(reservations.reference, reference));
  if (!row || !tokenMatches(token, row.hash)) return Response.redirect(lookup, 303);

  await grantBookingAccess(reference);
  return Response.redirect(new URL(`/booking/${reference}`, request.url), 303);
}

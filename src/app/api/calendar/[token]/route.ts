import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { calendarIntegrations } from "@/db/schema";
import { buildCalendar } from "@/lib/ical/export";
import { exportableBlocks } from "@/lib/ical/sync";

/**
 * Private export feed for other channels (e.g. paste into Airbnb's "Import calendar").
 * The unguessable token in the URL is the credential; the feed contains no guest data.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/calendar/[token]">): Promise<Response> {
  await connection();
  const { token } = await ctx.params;
  const clean = token.replace(/\.ics$/, "");
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(clean)) return new Response("Not found", { status: 404 });
  const [integration] = await db.select({ id: calendarIntegrations.id }).from(calendarIntegrations).where(eq(calendarIntegrations.exportToken, clean));
  if (!integration) return new Response("Not found", { status: 404 });
  const body = buildCalendar("Jay Jordans Apartments — direct bookings", await exportableBlocks(db));
  return new Response(body, {
    headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}

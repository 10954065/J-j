import { timingSafeEqual } from "node:crypto";
import { and, eq, notExists } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { notifications, reservations } from "@/db/schema";
import { env } from "@/env";
import { addDays, propertyToday } from "@/lib/booking/dates";
import { expireStaleHolds } from "@/lib/booking/engine";
import { notifyReservation } from "@/lib/email/notify";
import { dueIntegrations, syncIntegration } from "@/lib/ical/sync";

const REMINDER_DAYS_BEFORE = 2;

function authorised(request: Request): boolean {
  const secret = env().CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * Scheduled maintenance (Vercel Cron or any external scheduler with the bearer secret):
 * expire lapsed holds, sync due external calendars, send pre-arrival reminders.
 */
export async function GET(request: Request): Promise<Response> {
  await connection();
  if (!authorised(request)) return new Response("Unauthorized", { status: 401 });

  const expired = await expireStaleHolds(db);

  const syncs: { id: string; status: string; error?: string }[] = [];
  for (const id of await dueIntegrations(db)) {
    const result = await syncIntegration(db, id, "schedule");
    syncs.push({ id, status: result.status, error: result.error });
  }

  const arrival = addDays(propertyToday(), REMINDER_DAYS_BEFORE);
  const due = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(
      and(
        eq(reservations.checkIn, arrival),
        eq(reservations.status, "confirmed"),
        notExists(db.select({ id: notifications.id }).from(notifications).where(and(eq(notifications.reservationId, reservations.id), eq(notifications.template, "checkin_reminder")))),
      ),
    );
  for (const r of due) await notifyReservation(r.id, "checkin_reminder");

  return Response.json({ expiredHolds: expired.length, syncs, remindersSent: due.length }, { headers: { "cache-control": "no-store" } });
}

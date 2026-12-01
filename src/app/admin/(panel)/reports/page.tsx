import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { analyticsEvents, inventoryNights, payments, reservations } from "@/db/schema";
import { Card, PageHeader, Table } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { formatMoney } from "@/lib/booking/money";

const FUNNEL = [
  ["booking_search", "Searched dates"],
  ["availability_check", "Checked availability"],
  ["reservation_start", "Started reservation"],
  ["reservation_complete", "Completed reservation"],
  ["payment_start", "Opened payment"],
  ["whatsapp_click", "WhatsApp clicks"],
  ["contact_submit", "Contact enquiries"],
] as const;

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

function lastMonths(n: number): string[] {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7)).reverse();
}

export default async function ReportsPage() {
  await requirePermission("reports.view");
  const months = lastMonths(12);
  const since = `${months[0]}-01`;
  const sinceDate = new Date(`${since}T00:00:00Z`);
  const funnelSince = daysAgo(30);

  const [nights, revenue, created, sources, funnel] = await Promise.all([
    db
      .select({ month: sql<string>`to_char(${inventoryNights.night}, 'YYYY-MM')`, nights: sql<number>`count(distinct ${inventoryNights.night})::int` })
      .from(inventoryNights)
      .innerJoin(reservations, eq(reservations.id, inventoryNights.reservationId))
      .where(and(gte(inventoryNights.night, since), inArray(reservations.status, ["confirmed", "checked_in", "checked_out"])))
      .groupBy(sql`1`),
    db
      .select({ month: sql<string>`to_char(${payments.paidAt}, 'YYYY-MM')`, total: sql<number>`sum(${payments.amount})::int` })
      .from(payments)
      .where(and(eq(payments.status, "success"), gte(payments.paidAt, sinceDate)))
      .groupBy(sql`1`),
    db.select({ month: sql<string>`to_char(${reservations.createdAt}, 'YYYY-MM')`, n: count() }).from(reservations).where(gte(reservations.createdAt, sinceDate)).groupBy(sql`1`),
    db.select({ source: reservations.source, n: count() }).from(reservations).where(inArray(reservations.status, ["confirmed", "checked_in", "checked_out"])).groupBy(reservations.source),
    db.select({ name: analyticsEvents.name, n: count() }).from(analyticsEvents).where(gte(analyticsEvents.createdAt, funnelSince)).groupBy(analyticsEvents.name),
  ]);

  const daysIn = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)), 0)).getUTCDate();
  const rows = months.map((m) => {
    const n = nights.find((x) => x.month === m)?.nights ?? 0;
    return {
      month: m,
      nights: n,
      occupancy: Math.round((n / daysIn(m)) * 100),
      revenue: revenue.find((x) => x.month === m)?.total ?? 0,
      bookings: created.find((x) => x.month === m)?.n ?? 0,
    };
  });
  const maxOcc = Math.max(1, ...rows.map((r) => r.occupancy));
  const searches = Math.max(1, funnel.find((f) => f.name === "booking_search")?.n ?? 1);

  return (
    <>
      <PageHeader title="Reports" description="Occupancy counts confirmed, in-house and completed stays. Revenue counts payments verified by Paystack or recorded offline, by the month received." />
      <Card title="Last 12 months" className="mb-6">
        <div className="mb-6 flex h-40 items-end gap-2" role="img" aria-label="Monthly occupancy chart">
          {rows.map((r) => (
            <div key={r.month} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[0.65rem] text-muted">{r.occupancy}%</span>
              <div className="w-full rounded-t bg-forest" style={{ height: `${Math.max(2, (r.occupancy / maxOcc) * 110)}px` }} />
              <span className="text-[0.65rem] text-muted">{r.month.slice(5)}</span>
            </div>
          ))}
        </div>
        <Table head={["Month", "Booked nights", "Occupancy", "Revenue received", "New reservations"]}>
          {rows.map((r) => (
            <tr key={r.month}>
              <td className="px-4 py-2.5">{r.month}</td>
              <td className="px-4 py-2.5">{r.nights}</td>
              <td className="px-4 py-2.5">{r.occupancy}%</td>
              <td className="px-4 py-2.5">{formatMoney(r.revenue)}</td>
              <td className="px-4 py-2.5">{r.bookings}</td>
            </tr>
          ))}
        </Table>
      </Card>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Direct-booking funnel · last 30 days">
          <p className="mb-4 text-sm text-muted">Anonymous, cookieless counts — no personal data is recorded.</p>
          <ul className="space-y-2">
            {FUNNEL.map(([key, label]) => {
              const n = funnel.find((f) => f.name === key)?.n ?? 0;
              return (
                <li key={key} className="text-sm">
                  <div className="flex justify-between">
                    <span>{label}</span>
                    <span className="font-semibold">{n}</span>
                  </div>
                  <div className="mt-1 h-2 rounded bg-sand">
                    <div className="h-2 rounded bg-ochre" style={{ width: `${Math.min(100, (n / searches) * 100)}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Confirmed stays by source">
          <ul className="divide-y divide-ink/8 text-sm">
            {sources.map((s) => (
              <li key={s.source} className="flex justify-between py-2.5">
                <span>{s.source === "direct" ? "Website (direct)" : s.source.replace("_", " ")}</span>
                <span className="font-semibold">{s.n}</span>
              </li>
            ))}
            {sources.length === 0 && <li className="py-2.5 text-muted">No confirmed stays yet.</li>}
          </ul>
        </Card>
      </div>
    </>
  );
}

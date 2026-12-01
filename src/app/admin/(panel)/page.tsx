import Link from "next/link";
import { Badge, Card, Empty, PageHeader, Stat, primaryLink, secondaryLink } from "@/components/admin/ui";
import { dashboardStats } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/auth/session";
import { formatStayDate } from "@/lib/booking/dates";
import { formatMoney } from "@/lib/booking/money";
import { integrations } from "@/env";

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const user = await requirePermission("dashboard.view");
  const [stats, params] = await Promise.all([dashboardStats(), searchParams]);
  const setup = [
    !integrations.paystack() && "Online payments are off (no Paystack keys) — bookings arrive as reservation requests.",
    !integrations.email() && "Email sending is off (no Resend key) — guest emails are recorded but not delivered.",
  ].filter(Boolean) as string[];

  return (
    <>
      <PageHeader
        title={`Good day, ${user.name.split(" ")[0]}.`}
        description="Live figures from the reservation database."
        actions={
          <>
            <Link href="/admin/reservations/new" className={primaryLink}>New booking</Link>
            <Link href="/admin/calendar" className={secondaryLink}>Calendar</Link>
          </>
        }
      />
      {params.denied && <p role="alert" className="mb-6 rounded-xl bg-danger/10 p-4 text-sm text-danger">Your role does not have access to that area.</p>}
      {setup.length > 0 && (
        <div className="mb-8 rounded-xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
          <p className="font-semibold">Setup</p>
          <ul className="mt-1 list-disc pl-5">{setup.map((s) => <li key={s}>{s}</li>)}</ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Reservations" value={stats.total} hint="All time" href="/admin/reservations" />
        <Stat label="Pending requests" value={stats.statusCounts.pending} hint={`${stats.statusCounts.awaiting_payment} awaiting payment`} href="/admin/reservations?status=pending" />
        <Stat label="Confirmed" value={stats.statusCounts.confirmed} hint={`${stats.statusCounts.cancelled} cancelled`} href="/admin/reservations?status=confirmed" />
        <Stat label="Occupancy" value={`${stats.occupancy}%`} hint="Confirmed nights, next 30 days" />
        <Stat label="Revenue received" value={formatMoney(stats.revenue)} hint="Verified payments, net of refunds" href="/admin/reports" />
        <Stat label="This month" value={formatMoney(stats.revenueMonth)} hint="Verified payments" />
        <Stat label="In house" value={stats.inHouse.length} hint="Current guests" />
        <Stat label="New enquiries" value={stats.newEnquiries} href="/admin/enquiries" />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <Card title="Needs attention">
          {stats.attention.length === 0 ? (
            <Empty>Nothing needs attention.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8">
              {stats.attention.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <div>
                    <Link href={`/admin/reservations/${r.id}`} className="font-semibold underline-offset-4 hover:underline">{r.reference}</Link>
                    <p className="text-muted">{r.needsAttention ?? `Request for ${formatStayDate(r.checkIn)} awaiting confirmation`}</p>
                  </div>
                  <Badge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Arrivals — next 14 days">
          {stats.upcoming.length === 0 ? (
            <Empty>No arrivals in the next two weeks.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8">
              {stats.upcoming.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <Link href={`/admin/reservations/${r.id}`} className="font-semibold underline-offset-4 hover:underline">{r.firstName} {r.lastName}</Link>
                    <p className="text-muted">{formatStayDate(r.checkIn)} → {formatStayDate(r.checkOut)} · {r.guests} guests</p>
                  </div>
                  <Badge status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="In house">
          {stats.inHouse.length === 0 ? (
            <Empty>No guests in house today.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8">
              {stats.inHouse.map((r) => (
                <li key={r.id} className="flex justify-between py-3 text-sm">
                  <Link href={`/admin/reservations/${r.id}`} className="font-semibold">{r.firstName} {r.lastName}</Link>
                  <span className="text-muted">Departs {formatStayDate(r.checkOut)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Recent activity">
          {stats.activity.length === 0 ? (
            <Empty>No activity yet.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8 text-sm">
              {stats.activity.map((a) => (
                <li key={a.id} className="flex justify-between gap-4 py-2.5">
                  <span>
                    <span className="font-medium">{a.userName ?? "System / guest"}</span> · {a.action}
                  </span>
                  <time className="shrink-0 text-muted" dateTime={a.createdAt.toISOString()}>
                    {a.createdAt.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Accra" })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

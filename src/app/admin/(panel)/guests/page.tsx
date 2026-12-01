import Link from "next/link";
import { count, desc, eq, ilike, max, or, sum } from "drizzle-orm";
import { db } from "@/db";
import { guests, reservations } from "@/db/schema";
import { Empty, PageHeader, Table } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { formatMoney } from "@/lib/booking/money";

export default async function GuestsPage({ searchParams }: PageProps<"/admin/guests">) {
  await requirePermission("guests.view");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.replace(/[%_]/g, "").slice(0, 80) : "";
  const term = `%${q}%`;
  const rows = await db
    .select({ g: guests, stays: count(reservations.id), lastStay: max(reservations.checkIn), paid: sum(reservations.amountPaid) })
    .from(guests)
    .leftJoin(reservations, eq(reservations.guestId, guests.id))
    .where(q ? or(ilike(guests.email, term), ilike(guests.firstName, term), ilike(guests.lastName, term), ilike(guests.phone, term)) : undefined)
    .groupBy(guests.id)
    .orderBy(desc(max(reservations.checkIn)))
    .limit(200);

  return (
    <>
      <PageHeader title="Guests" description="Guest records are created by reservations. Personal data is visible only to roles with guest access." />
      <form role="search" className="mb-6 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search name, email or phone" aria-label="Search guests" className="h-10 w-full max-w-md rounded-lg px-3 text-sm ring-1 ring-ink/15" />
        <button className="h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-ivory">Search</button>
      </form>
      {rows.length === 0 ? (
        <Empty>No guests found.</Empty>
      ) : (
        <Table head={["Guest", "Contact", "Reservations", "Last stay", "Paid", "Marketing"]}>
          {rows.map(({ g, stays, lastStay, paid }) => (
            <tr key={g.id}>
              <td className="px-4 py-3 font-semibold">
                <Link href={`/admin/guests/${g.id}`} className="underline-offset-4 hover:underline">{g.firstName} {g.lastName}</Link>
              </td>
              <td className="px-4 py-3">{g.email}<span className="block text-xs text-muted">{g.phone}</span></td>
              <td className="px-4 py-3">{stays}</td>
              <td className="px-4 py-3">{lastStay ?? "—"}</td>
              <td className="px-4 py-3">{formatMoney(Number(paid ?? 0))}</td>
              <td className="px-4 py-3">{g.marketingConsent ? "Opted in" : "—"}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

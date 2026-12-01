import Link from "next/link";
import { Badge, Empty, PageHeader, Table, primaryLink, secondaryLink } from "@/components/admin/ui";
import { ALL_STATUSES, listReservations } from "@/lib/admin/queries";
import { requirePermission } from "@/lib/auth/session";
import { formatStayDate } from "@/lib/booking/dates";
import { formatMoney } from "@/lib/booking/money";

export default async function ReservationsPage({ searchParams }: PageProps<"/admin/reservations">) {
  await requirePermission("reservations.view");
  const params = await searchParams;
  const get = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);
  const filters = { q: get("q"), status: get("status"), from: get("from"), to: get("to"), page: Number(get("page") ?? 1) || 1 };
  const { rows, total, page, pages } = await listReservations(filters);
  const query = (overrides: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filters, ...overrides })) if (v !== undefined && v !== "") p.set(k, String(v));
    return `?${p.toString()}`;
  };

  return (
    <>
      <PageHeader
        title="Reservations"
        description={`${total} reservation${total === 1 ? "" : "s"} match.`}
        actions={
          <>
            <Link href="/admin/reservations/new" className={primaryLink}>New booking</Link>
            <a href={`/admin/reservations/export${query({ page: undefined })}`} className={secondaryLink}>Export CSV</a>
          </>
        }
      />
      <form className="mb-6 grid gap-3 rounded-xl bg-paper p-4 ring-1 ring-ink/10 md:grid-cols-5" role="search">
        <input name="q" defaultValue={filters.q} placeholder="Reference, name, email or phone" aria-label="Search" className="h-10 rounded-lg px-3 text-sm ring-1 ring-ink/15 md:col-span-2" />
        <select name="status" defaultValue={filters.status ?? ""} aria-label="Status" className="h-10 rounded-lg px-3 text-sm ring-1 ring-ink/15">
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace("_", " ")}</option>
          ))}
        </select>
        <div className="flex gap-2">
          <input type="date" name="from" defaultValue={filters.from} aria-label="Staying from" className="h-10 min-w-0 flex-1 rounded-lg px-2 text-sm ring-1 ring-ink/15" />
          <input type="date" name="to" defaultValue={filters.to} aria-label="Staying until" className="h-10 min-w-0 flex-1 rounded-lg px-2 text-sm ring-1 ring-ink/15" />
        </div>
        <button className="h-10 rounded-lg bg-ink text-sm font-semibold text-ivory">Filter</button>
      </form>

      {rows.length === 0 ? (
        <Empty>No reservations match these filters.</Empty>
      ) : (
        <Table head={["Reference", "Guest", "Stay", "Guests", "Total", "Paid", "Status", "Source"]}>
          {rows.map(({ r, g }) => (
            <tr key={r.id} className="hover:bg-sand/40">
              <td className="px-4 py-3 font-semibold">
                <Link href={`/admin/reservations/${r.id}`} className="underline-offset-4 hover:underline">{r.reference}</Link>
                {r.needsAttention && <span className="ml-2 text-danger" title={r.needsAttention}>●</span>}
              </td>
              <td className="px-4 py-3">{g.firstName} {g.lastName}<span className="block text-xs text-muted">{g.email}</span></td>
              <td className="px-4 py-3 whitespace-nowrap">{formatStayDate(r.checkIn)}<span className="block text-xs text-muted">{r.nights} night{r.nights === 1 ? "" : "s"}</span></td>
              <td className="px-4 py-3">{r.adults + r.children}</td>
              <td className="px-4 py-3 whitespace-nowrap">{r.totalAmount === null ? "—" : formatMoney(r.totalAmount, r.currency)}</td>
              <td className="px-4 py-3 whitespace-nowrap">{formatMoney(r.amountPaid, r.currency)}</td>
              <td className="px-4 py-3"><Badge status={r.status} /></td>
              <td className="px-4 py-3 text-muted">{r.source.replace("_", " ")}</td>
            </tr>
          ))}
        </Table>
      )}
      {pages > 1 && (
        <nav aria-label="Pagination" className="mt-6 flex items-center gap-3 text-sm">
          {page > 1 && <Link className={secondaryLink} href={query({ page: page - 1 })}>Previous</Link>}
          <span className="text-muted">Page {page} of {pages}</span>
          {page < pages && <Link className={secondaryLink} href={query({ page: page + 1 })}>Next</Link>}
        </nav>
      )}
    </>
  );
}

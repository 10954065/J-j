import { connection, type NextRequest } from "next/server";
import { listReservations, PAGE_SIZE } from "@/lib/admin/queries";
import { can } from "@/lib/auth/permissions";
import { audit, currentUser } from "@/lib/auth/session";

function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  // Neutralise spreadsheet formula injection and quote every cell.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: NextRequest): Promise<Response> {
  await connection();
  const user = await currentUser();
  if (!user || !can(user.role, "reservations.view")) return new Response("Forbidden", { status: 403 });
  const p = request.nextUrl.searchParams;
  const filters = { q: p.get("q") ?? undefined, status: p.get("status") ?? undefined, from: p.get("from") ?? undefined, to: p.get("to") ?? undefined };

  const header = ["Reference", "Status", "Source", "Check-in", "Check-out", "Nights", "Adults", "Children", "Rooms", "Guest", "Email", "Phone", "Currency", "Total", "Paid", "Created"];
  const lines = [header.map(csvCell).join(",")];
  for (let page = 1; page <= 200; page++) {
    const { rows, pages } = await listReservations({ ...filters, page });
    for (const { r, g } of rows) {
      lines.push(
        [r.reference, r.status, r.source, r.checkIn, r.checkOut, r.nights, r.adults, r.children, r.roomsAllocated, `${g.firstName} ${g.lastName}`, g.email, g.phone, r.currency, r.totalAmount === null ? "" : (r.totalAmount / 100).toFixed(2), (r.amountPaid / 100).toFixed(2), r.createdAt.toISOString()]
          .map(csvCell)
          .join(","),
      );
    }
    if (page >= pages || rows.length < PAGE_SIZE) break;
  }
  await audit(user, "reservations.export", "reservation", null, { filters, rows: lines.length - 1 });
  return new Response(lines.join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="reservations-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}

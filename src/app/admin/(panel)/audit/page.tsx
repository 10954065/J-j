import { desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, users } from "@/db/schema";
import { Empty, PageHeader, Table } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";

export default async function AuditPage({ searchParams }: PageProps<"/admin/audit">) {
  await requirePermission("audit.view");
  const params = await searchParams;
  const action = typeof params.action === "string" ? params.action.replace(/[%_]/g, "").slice(0, 60) : "";
  const rows = await db
    .select({ a: auditLogs, name: users.name, email: users.email })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.userId))
    .where(action ? ilike(auditLogs.action, `${action}%`) : undefined)
    .orderBy(desc(auditLogs.createdAt))
    .limit(300);
  return (
    <>
      <PageHeader title="Audit log" description="Every sensitive action — sign-ins, status changes, payments, price and content edits — with who did it and when." />
      <form role="search" className="mb-6 flex gap-2">
        <input name="action" defaultValue={action} placeholder="Filter by action, e.g. reservation. or payment." aria-label="Filter actions" className="h-10 w-full max-w-md rounded-lg px-3 text-sm ring-1 ring-ink/15" />
        <button className="h-10 rounded-lg bg-ink px-4 text-sm font-semibold text-ivory">Filter</button>
      </form>
      {rows.length === 0 ? (
        <Empty>No entries.</Empty>
      ) : (
        <Table head={["When", "Who", "Action", "Record", "Details"]}>
          {rows.map(({ a, name, email }) => (
            <tr key={a.id} className="align-top">
              <td className="whitespace-nowrap px-4 py-2.5 text-muted">{a.createdAt.toLocaleString("en-GB", { timeZone: "Africa/Accra" })}</td>
              <td className="px-4 py-2.5">
                {name ?? "System / guest"}
                <span className="block text-xs text-muted">{email}</span>
              </td>
              <td className="px-4 py-2.5 font-medium">{a.action}</td>
              <td className="px-4 py-2.5 text-xs text-muted">{a.entity}{a.entityId ? ` · ${a.entityId.slice(0, 8)}` : ""}</td>
              <td className="max-w-md break-all px-4 py-2.5 font-mono text-xs text-muted">{a.details ? JSON.stringify(a.details) : ""}</td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}

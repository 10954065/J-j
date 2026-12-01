import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { guests, reservations } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, PageHeader, Table, TextArea } from "@/components/admin/ui";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { formatStayDate } from "@/lib/booking/dates";
import { formatMoney } from "@/lib/booking/money";
import { anonymiseGuest, updateGuestNotes } from "../actions";

export default async function GuestPage({ params }: PageProps<"/admin/guests/[id]">) {
  const user = await requirePermission("guests.view");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [g] = await db.select().from(guests).where(eq(guests.id, id));
  if (!g) notFound();
  const stays = await db.select().from(reservations).where(eq(reservations.guestId, id)).orderBy(desc(reservations.checkIn));
  const active = stays.some((s) => ["pending", "awaiting_payment", "confirmed", "checked_in"].includes(s.status));

  return (
    <>
      <PageHeader title={`${g.firstName} ${g.lastName}`} description={`${g.email} · ${g.phone ?? ""}${g.country ? ` · ${g.country}` : ""}`} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Table head={["Reference", "Stay", "Guests", "Total", "Status"]}>
            {stays.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-semibold">
                  <Link href={`/admin/reservations/${s.id}`} className="underline-offset-4 hover:underline">{s.reference}</Link>
                </td>
                <td className="px-4 py-3">{formatStayDate(s.checkIn)} → {formatStayDate(s.checkOut)}</td>
                <td className="px-4 py-3">{s.adults + s.children}</td>
                <td className="px-4 py-3">{s.totalAmount === null ? "—" : formatMoney(s.totalAmount, s.currency)}</td>
                <td className="px-4 py-3"><Badge status={s.status} /></td>
              </tr>
            ))}
          </Table>
        </div>
        <div className="space-y-6">
          <Card title="Notes">
            <ActionForm action={updateGuestNotes} className="space-y-3">
              <input type="hidden" name="id" value={g.id} />
              <TextArea label="Preferences, staff notes" name="notes" rows={5} defaultValue={g.notes ?? ""} />
              <SubmitButton variant="secondary">Save</SubmitButton>
            </ActionForm>
            <p className="mt-3 text-xs text-muted">Marketing consent: {g.marketingConsent ? "yes" : "no"}</p>
          </Card>
          {can(user.role, "settings.manage") && (
            <Card title="Privacy request">
              <p className="text-sm text-graphite">Erase this guest&apos;s personal details on request. Reservation and payment records are kept for accounting, without the name, email or phone.</p>
              {active ? (
                <p className="mt-3 text-sm text-danger">This guest has an active reservation — erase after the stay is complete.</p>
              ) : (
                <ActionForm action={anonymiseGuest} confirm="Permanently erase this guest's personal details?" className="mt-3">
                  <input type="hidden" name="id" value={g.id} />
                  <SubmitButton variant="danger">Erase personal data</SubmitButton>
                </ActionForm>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

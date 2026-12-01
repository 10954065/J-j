import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accommodationOptions, accommodationUnits, auditLogs, guests, notifications, payments, reservationItems, reservations, users } from "@/db/schema";
import { integrations } from "@/env";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Checkbox, Input, PageHeader, TextArea, secondaryLink } from "@/components/admin/ui";
import { PriceSummary } from "@/components/booking/PriceSummary";
import { moneyInput } from "@/lib/admin/result";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { formatStayDate } from "@/lib/booking/dates";
import { canTransition } from "@/lib/booking/engine";
import { formatMoney } from "@/lib/booking/money";
import { changeStatus, recordPayment, requestPayment, setPrice, updateNotes } from "../actions";

const TRANSITION_BUTTONS = [
  { to: "confirmed", label: "Confirm reservation", variant: "primary" },
  { to: "checked_in", label: "Check in", variant: "primary" },
  { to: "checked_out", label: "Check out", variant: "secondary" },
] as const;

const when = (d: Date) => d.toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Accra" });

export default async function ReservationDetail({ params }: PageProps<"/admin/reservations/[id]">) {
  const user = await requirePermission("reservations.view");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [row] = await db
    .select({ r: reservations, g: guests, o: accommodationOptions })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .innerJoin(accommodationOptions, eq(accommodationOptions.id, reservations.optionId))
    .where(eq(reservations.id, id));
  if (!row) notFound();
  const { r, g, o } = row;
  const [rooms, paymentRows, mail, history] = await Promise.all([
    db.select({ name: accommodationUnits.name }).from(reservationItems).innerJoin(accommodationUnits, eq(accommodationUnits.id, reservationItems.unitId)).where(eq(reservationItems.reservationId, id)),
    db.select().from(payments).where(eq(payments.reservationId, id)).orderBy(desc(payments.createdAt)),
    db.select().from(notifications).where(eq(notifications.reservationId, id)).orderBy(desc(notifications.createdAt)),
    db.select({ a: auditLogs, name: users.name }).from(auditLogs).leftJoin(users, eq(users.id, auditLogs.userId)).where(and(eq(auditLogs.entity, "reservation"), eq(auditLogs.entityId, id))).orderBy(desc(auditLogs.createdAt)),
  ]);
  const manage = can(user.role, "reservations.manage");
  const outstanding = r.totalAmount === null ? null : Math.max(0, r.totalAmount - r.amountPaid);
  const facts: [string, React.ReactNode][] = [
    ["Status", <Badge key="s" status={r.status} />],
    ["Source", r.source.replace("_", " ")],
    ["Guests", `${r.adults} adults, ${r.children} children`],
    ["Rooms prepared", `${r.roomsAllocated}: ${rooms.map((x) => x.name).join(", ")}`],
    ["Arrival time", r.arrivalTime ?? "—"],
    ["Hold expires", r.holdExpiresAt ? when(r.holdExpiresAt) : "—"],
    ["Policies accepted", `${r.policyVersion}`],
    ["Created", when(r.createdAt)],
    ["Cancellation", r.cancelReason ?? "—"],
  ];

  return (
    <>
      <PageHeader
        title={`${r.reference} · ${g.firstName} ${g.lastName}`}
        description={`${o.name} · ${formatStayDate(r.checkIn)} → ${formatStayDate(r.checkOut)} · ${r.nights} night${r.nights === 1 ? "" : "s"}`}
        actions={<Link href="/admin/reservations" className={secondaryLink}>All reservations</Link>}
      />
      {r.needsAttention && <p role="alert" className="mb-6 rounded-xl bg-danger/10 p-4 text-sm text-danger">{r.needsAttention}</p>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Stay">
            <dl className="grid gap-4 text-sm sm:grid-cols-3">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="eyebrow text-muted">{k}</dt>
                  <dd className="mt-1 break-words">{v}</dd>
                </div>
              ))}
            </dl>
            {r.specialRequests && (
              <p className="mt-5 rounded-lg bg-sand/60 p-3 text-sm">
                <span className="font-semibold">Guest requests:</span> {r.specialRequests}
              </p>
            )}
          </Card>

          {manage && (
            <Card title="Actions">
              <div className="flex flex-wrap gap-2">
                {TRANSITION_BUTTONS.filter((t) => canTransition(r.status, t.to)).map((t) => (
                  <ActionForm key={t.to} action={changeStatus}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="to" value={t.to} />
                    <SubmitButton variant={t.variant}>{t.label}</SubmitButton>
                  </ActionForm>
                ))}
                {integrations.paystack() && ["pending", "awaiting_payment"].includes(r.status) && r.totalAmount !== null && (
                  <ActionForm action={requestPayment}>
                    <input type="hidden" name="id" value={r.id} />
                    <SubmitButton variant="secondary">Send payment request</SubmitButton>
                  </ActionForm>
                )}
              </div>
              {canTransition(r.status, "cancelled") && (
                <ActionForm action={changeStatus} className="mt-6 grid gap-3 border-t border-ink/10 pt-5 sm:grid-cols-[1fr_auto] sm:items-end" confirm="Cancel this reservation and release its dates?">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="to" value="cancelled" />
                  <Input label="Cancellation reason" name="reason" required placeholder="e.g. Guest request by phone" />
                  <SubmitButton variant="danger">Cancel reservation</SubmitButton>
                </ActionForm>
              )}
            </Card>
          )}

          <Card title="History">
            <ul className="space-y-2 text-sm">
              {history.map(({ a, name }) => (
                <li key={a.id} className="flex justify-between gap-4">
                  <span>
                    <span className="font-medium">{name ?? "System / guest"}</span> · {a.action}
                  </span>
                  <time className="shrink-0 text-muted">{when(a.createdAt)}</time>
                </li>
              ))}
              {history.length === 0 && <li className="text-muted">Created online by the guest.</li>}
            </ul>
          </Card>

          <Card title="Emails">
            <ul className="space-y-2 text-sm">
              {mail.map((n) => (
                <li key={n.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {n.subject} <span className="text-muted">→ {n.recipient}</span>
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge status={n.status} />
                    {n.error && <span className="text-xs text-muted">{n.error}</span>}
                  </span>
                </li>
              ))}
              {mail.length === 0 && <li className="text-muted">No emails yet.</li>}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Guest">
            <p className="font-semibold">{g.firstName} {g.lastName}</p>
            <p className="text-sm"><a href={`mailto:${g.email}`} className="underline-offset-4 hover:underline">{g.email}</a></p>
            <p className="text-sm"><a href={`tel:${g.phone}`}>{g.phone}</a></p>
            {g.country && <p className="text-sm text-muted">{g.country}</p>}
            <Link href={`/admin/guests/${g.id}`} className="mt-3 inline-block text-sm underline underline-offset-4">Guest profile</Link>
          </Card>

          <Card title="Payment">
            <PriceSummary snapshot={r.pricing} nights={r.nights} unpricedMessage="Not priced yet — set the agreed price below." />
            <dl className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-sm">
              <div className="flex justify-between"><dt>Paid</dt><dd>{formatMoney(r.amountPaid, r.currency)}</dd></div>
              {outstanding !== null && <div className="flex justify-between font-semibold"><dt>Outstanding</dt><dd>{formatMoney(outstanding, r.currency)}</dd></div>}
            </dl>
            {paymentRows.length > 0 && (
              <ul className="mt-4 space-y-2 text-xs">
                {paymentRows.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <span>
                      {formatMoney(p.amount, p.currency)} · {p.provider}/{p.kind}
                      <span className="block text-muted">{p.reference}{p.note ? ` · ${p.note}` : ""}</span>
                    </span>
                    <Badge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
            {manage && ["pending", "awaiting_payment", "confirmed"].includes(r.status) && (
              <ActionForm action={setPrice} className="mt-5 space-y-3 border-t border-ink/10 pt-4">
                <input type="hidden" name="id" value={r.id} />
                <p className="text-sm font-semibold">{r.totalAmount === null ? "Set agreed price" : "Adjust price"}</p>
                <Input label={`Total (${r.currency})`} name="total" inputMode="decimal" defaultValue={moneyInput(r.totalAmount)} required />
                <Input label="Deposit due (optional)" name="deposit" inputMode="decimal" defaultValue={moneyInput(r.depositDue)} />
                <SubmitButton variant="secondary">Save price</SubmitButton>
              </ActionForm>
            )}
            {can(user.role, "payments.record") && !["expired", "refunded"].includes(r.status) && (
              <ActionForm action={recordPayment} className="mt-5 space-y-3 border-t border-ink/10 pt-4" resetOnSuccess>
                <input type="hidden" name="id" value={r.id} />
                <p className="text-sm font-semibold">Record offline payment</p>
                <Input label={`Amount received (${r.currency})`} name="amount" inputMode="decimal" required />
                <Input label="Note / reference" name="note" required placeholder="e.g. Mobile money ref 12345" />
                <SubmitButton variant="secondary">Record payment</SubmitButton>
              </ActionForm>
            )}
          </Card>

          {manage && (
            <Card title="Internal notes">
              <ActionForm action={updateNotes} className="space-y-3">
                <input type="hidden" name="id" value={r.id} />
                <TextArea label="Notes (staff only)" name="internalNotes" rows={4} defaultValue={r.internalNotes ?? ""} />
                {r.needsAttention && <Checkbox label="Mark attention item resolved" name="clearAttention" />}
                <SubmitButton variant="secondary">Save notes</SubmitButton>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

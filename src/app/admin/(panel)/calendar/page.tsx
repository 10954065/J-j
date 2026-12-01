import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Empty, Input, PageHeader, Select, secondaryLink } from "@/components/admin/ui";
import { calendarMonth } from "@/lib/admin/queries";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/session";
import { addDays, eachNight, formatStayDate, isoWeekday, propertyToday } from "@/lib/booking/dates";
import { addBlock, removeBlock } from "./actions";

const STATUS_COLOURS: Record<string, string> = {
  pending: "bg-amber-200 text-amber-950",
  awaiting_payment: "bg-orange-200 text-orange-950",
  confirmed: "bg-emerald-200 text-emerald-950",
  checked_in: "bg-sky-200 text-sky-950",
  checked_out: "bg-stone text-ink",
};
const BLOCK_COLOURS: Record<string, string> = {
  external: "bg-rose-200 text-rose-950",
  manual: "bg-ink text-ivory",
  maintenance: "bg-graphite text-ivory",
};

export default async function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  const user = await requirePermission("calendar.view");
  const params = await searchParams;
  const today = propertyToday();
  const month = typeof params.m === "string" && /^\d{4}-\d{2}$/.test(params.m) ? params.m : today.slice(0, 7);
  const first = `${month}-01`;
  const [y, m] = month.split("-").map(Number);
  const next = `${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, "0")}`;
  const prev = `${m === 1 ? y - 1 : y}-${String(m === 1 ? 12 : m - 1).padStart(2, "0")}`;
  const last = addDays(`${next}-01`, -1);
  const { bookings, blocks } = await calendarMonth(first, addDays(last, 1));
  const days = eachNight(first, addDays(last, 1));
  const leading = isoWeekday(first) - 1;
  const monthName = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${first}T00:00:00Z`));

  return (
    <>
      <PageHeader
        title="Calendar"
        description="Direct reservations, imported external bookings and manual blocks. A booked night shows on its arrival date through the night before departure."
        actions={
          <>
            <Link href={`?m=${prev}`} className={secondaryLink}>← {prev}</Link>
            <Link href={`?m=${today.slice(0, 7)}`} className={secondaryLink}>Today</Link>
            <Link href={`?m=${next}`} className={secondaryLink}>{next} →</Link>
          </>
        }
      />
      <Card title={monthName}>
        <div className="mb-3 flex flex-wrap gap-3 text-xs">
          {Object.entries({ ...STATUS_COLOURS, ...BLOCK_COLOURS }).map(([k, c]) => (
            <span key={k} className={`rounded px-2 py-0.5 ${c}`}>{k.replace("_", " ")}</span>
          ))}
        </div>
        <div className="overflow-x-auto">
          <div className="grid min-w-[720px] grid-cols-7 gap-px overflow-hidden rounded-xl bg-ink/10 ring-1 ring-ink/10">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="bg-sand/70 px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted">{d}</div>
            ))}
            {Array.from({ length: leading }, (_, i) => <div key={`pad-${i}`} className="bg-ivory/60" />)}
            {days.map((day) => {
              const dayBookings = bookings.filter((b) => b.checkIn <= day && b.checkOut > day);
              const dayBlocks = blocks.filter((b) => b.startDate <= day && b.endDate > day);
              return (
                <div key={day} className={`min-h-24 bg-paper p-1.5 ${day === today ? "ring-2 ring-inset ring-ochre" : ""}`}>
                  <p className="text-xs font-semibold text-muted">{Number(day.slice(8))}</p>
                  <div className="mt-1 space-y-1">
                    {dayBookings.map((b) => (
                      <Link key={b.id} href={`/admin/reservations/${b.id}`} className={`block truncate rounded px-1.5 py-0.5 text-[0.7rem] ${STATUS_COLOURS[b.status] ?? "bg-sand"}`} title={`${b.reference} ${b.firstName} ${b.lastName}`}>
                        {b.checkIn === day ? "▸ " : ""}{b.firstName} {b.lastName.slice(0, 1)}.
                      </Link>
                    ))}
                    {dayBlocks.map((b) => (
                      <p key={b.id} className={`truncate rounded px-1.5 py-0.5 text-[0.7rem] ${BLOCK_COLOURS[b.type]}`} title={b.reason ?? b.type}>
                        {b.type === "external" ? "Airbnb" : b.reason ?? b.type}{b.conflictReservationId ? " ⚠" : ""}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {can(user.role, "calendar.manage") && (
          <Card title="Block dates">
            <ActionForm action={addBlock} className="grid gap-3 sm:grid-cols-2" resetOnSuccess>
              <Input label="First night" name="from" type="date" required />
              <Input label="Last night" name="to" type="date" required />
              <Select label="Type" name="type" options={[{ value: "manual", label: "Owner / private use" }, { value: "maintenance", label: "Maintenance" }]} />
              <Input label="Note" name="reason" placeholder="Shown to staff only" />
              <div className="sm:col-span-2">
                <SubmitButton>Block dates</SubmitButton>
              </div>
            </ActionForm>
          </Card>
        )}
        <Card title="Blocks this month">
          {blocks.length === 0 ? (
            <Empty>No blocks this month.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8 text-sm">
              {blocks.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <span className="font-medium">{formatStayDate(b.startDate)} → {formatStayDate(b.endDate)}</span>
                    <span className="block text-xs text-muted">
                      {b.type}{b.reason ? ` · ${b.reason}` : ""}{b.conflictReservationId ? " · conflicts with a direct reservation — resolve manually" : ""}
                    </span>
                  </span>
                  {can(user.role, "calendar.manage") && (
                    <ActionForm action={removeBlock} confirm="Remove this block and reopen the dates?">
                      <input type="hidden" name="id" value={b.id} />
                      <SubmitButton variant="secondary">Remove</SubmitButton>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { calendarIntegrations, calendarSyncLogs } from "@/db/schema";
import { env } from "@/env";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Checkbox, Input, PageHeader, Table } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { rotateExportToken, runSync, saveIntegration } from "./actions";

export default async function IntegrationsPage() {
  await requirePermission("integrations.manage");
  const integrations = await db.select().from(calendarIntegrations).orderBy(asc(calendarIntegrations.createdAt));
  const logs = await db.select().from(calendarSyncLogs).orderBy(desc(calendarSyncLogs.startedAt)).limit(30);
  const site = env().SITE_URL;

  return (
    <>
      <PageHeader title="Calendar sync" description="Keep Airbnb and direct bookings from overlapping by exchanging iCal calendars in both directions." />
      <div className="mb-6 rounded-xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-950 ring-1 ring-amber-200">
        <p className="font-semibold">Important: iCal is not real-time.</p>
        <p className="mt-1">
          Airbnb refreshes imported calendars on its own schedule (often every few hours), and this site imports Airbnb on the interval you set. During that gap the same dates could be booked on both channels. To reduce the risk: sync frequently, keep a short payment hold, and check the &ldquo;Needs attention&rdquo; list — any overlap is flagged there and on the calendar, never resolved automatically.
        </p>
      </div>

      {integrations.map((i) => {
        const exportUrl = `${site}/api/calendar/${i.exportToken}.ics`;
        return (
          <Card key={i.id} title={i.name} className="mb-6" actions={i.lastStatus ? <Badge status={i.lastStatus} label={`Last sync: ${i.lastStatus}`} /> : <Badge status="skipped" label="Never synced" />}>
            <div className="grid gap-6 xl:grid-cols-2">
              <div>
                <h3 className="font-semibold">1. Import Airbnb bookings here</h3>
                <p className="mt-1 text-sm text-graphite">
                  In Airbnb: Listing → Availability → Connect calendars → Export calendar. Copy the link and paste it below. The link is private — it is never shown on the website.
                </p>
                <ActionForm action={saveIntegration} className="mt-4 space-y-3">
                  <input type="hidden" name="id" value={i.id} />
                  <Input label="Name" name="name" defaultValue={i.name} />
                  <Input label="Airbnb export link (https://…ics)" name="importUrl" type="url" defaultValue={i.importUrl ?? ""} autoComplete="off" />
                  <Input label="Sync every (minutes)" name="syncIntervalMinutes" type="number" min={15} max={1440} defaultValue={i.syncIntervalMinutes} hint="Requires the scheduled job — see the operations guide." />
                  <Checkbox label="Active" name="active" defaultChecked={i.active} />
                  <SubmitButton>Save</SubmitButton>
                </ActionForm>
                <ActionForm action={runSync} className="mt-3">
                  <input type="hidden" name="id" value={i.id} />
                  <SubmitButton variant="secondary">Sync now</SubmitButton>
                </ActionForm>
                {i.lastError && <p className="mt-3 text-sm text-danger">Last error: {i.lastError}</p>}
              </div>
              <div>
                <h3 className="font-semibold">2. Send direct bookings to Airbnb</h3>
                <p className="mt-1 text-sm text-graphite">
                  In Airbnb: Availability → Connect calendars → Import calendar. Paste this link and name it &ldquo;Jay Jordans direct&rdquo;. It lists booked and blocked dates only — no guest details.
                </p>
                <p className="mt-4 break-all rounded-lg bg-sand/70 p-3 font-mono text-xs">{exportUrl}</p>
                <ActionForm action={rotateExportToken} confirm="Create a new link? The current one will stop working." className="mt-3">
                  <input type="hidden" name="id" value={i.id} />
                  <SubmitButton variant="secondary">Replace link</SubmitButton>
                </ActionForm>
              </div>
            </div>
          </Card>
        );
      })}

      <Card title="Add another calendar" className="mb-6">
        <ActionForm action={saveIntegration} className="grid gap-3 md:grid-cols-3" resetOnSuccess>
          <Input label="Name" name="name" placeholder="e.g. Booking.com" />
          <Input label="Import link (https://…)" name="importUrl" type="url" />
          <Input label="Sync every (minutes)" name="syncIntervalMinutes" type="number" defaultValue={60} />
          <Checkbox label="Active" name="active" defaultChecked />
          <div className="md:col-span-3"><SubmitButton>Add calendar</SubmitButton></div>
        </ActionForm>
      </Card>

      <Card title="Sync history">
        <Table head={["Started", "Calendar", "Trigger", "Result", "Events", "Added", "Changed", "Removed", "Conflicts"]}>
          {logs.map((l) => (
            <tr key={l.id}>
              <td className="whitespace-nowrap px-4 py-2.5">{l.startedAt.toLocaleString("en-GB", { timeZone: "Africa/Accra" })}</td>
              <td className="px-4 py-2.5">{integrations.find((i) => i.id === l.integrationId)?.name}</td>
              <td className="px-4 py-2.5 text-muted">{l.trigger.split(":")[0]}</td>
              <td className="px-4 py-2.5"><Badge status={l.status === "success" ? "success" : l.status === "failed" ? "failed" : "pending"} label={l.status} />{l.error && <span className="block text-xs text-danger">{l.error}</span>}</td>
              <td className="px-4 py-2.5">{l.eventsFound}</td>
              <td className="px-4 py-2.5">{l.created}</td>
              <td className="px-4 py-2.5">{l.updated}</td>
              <td className="px-4 py-2.5">{l.removed}</td>
              <td className={`px-4 py-2.5 ${l.conflicts ? "font-semibold text-danger" : ""}`}>{l.conflicts}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}


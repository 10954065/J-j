import { asc } from "drizzle-orm";
import { db } from "@/db";
import { accommodationOptions, properties } from "@/db/schema";
import { integrations } from "@/env";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Input, PageHeader, Select, TextArea } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { updateBookingSettings, updateContactSettings, updateOption } from "./actions";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function SettingsPage() {
  await requirePermission("settings.manage");
  const [[p], options] = await Promise.all([db.select().from(properties).limit(1), db.select().from(accommodationOptions).orderBy(asc(accommodationOptions.sortOrder))]);

  return (
    <>
      <PageHeader title="Booking settings" description="How reservations are taken, held and paid for, plus the contact details shown across the website." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Payments & holds">
          {!integrations.paystack() && (
            <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-amber-200">
              Paystack keys are not configured, so every booking is a reservation request regardless of this setting.
            </p>
          )}
          <ActionForm action={updateBookingSettings} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="propertyId" value={p.id} />
            <Select
              label="Payment policy"
              name="paymentMode"
              defaultValue={p.paymentMode}
              options={[
                { value: "request", label: "Reservation request — confirm then collect" },
                { value: "deposit", label: "Deposit online to confirm" },
                { value: "full", label: "Full payment online to confirm" },
              ]}
            />
            <Input label="Deposit %" name="depositPercent" type="number" min={10} max={100} defaultValue={p.depositPercent} />
            <Input label="Payment hold (minutes)" name="paymentHoldMinutes" type="number" min={10} max={1440} defaultValue={p.paymentHoldMinutes} hint="How long dates are held while a guest pays" />
            <Input label="Request hold (hours)" name="requestHoldHours" type="number" min={1} max={168} defaultValue={p.requestHoldHours} hint="How long a request holds dates awaiting your reply" />
            <Input label="Minimum notice (days)" name="minLeadDays" type="number" min={0} max={60} defaultValue={p.minLeadDays} />
            <Input label="Booking window (days ahead)" name="maxAdvanceDays" type="number" min={30} max={730} defaultValue={p.maxAdvanceDays} />
            <Input label="Check-in from" name="checkInTime" type="time" defaultValue={p.checkInTime} />
            <Input label="Check-out by" name="checkOutTime" type="time" defaultValue={p.checkOutTime} />
            <div className="sm:col-span-2">
              <SubmitButton>Save booking settings</SubmitButton>
            </div>
          </ActionForm>
        </Card>

        <Card title="Contact & location">
          <ActionForm action={updateContactSettings} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="propertyId" value={p.id} />
            <Input label="Phone" name="phone" defaultValue={p.phone ?? ""} placeholder="+233…" />
            <Input label="WhatsApp number" name="whatsapp" defaultValue={p.whatsapp ?? ""} placeholder="+233…" />
            <Input label="Reservations email" name="email" type="email" defaultValue={p.email ?? ""} />
            <Input label="Instagram URL" name="instagramUrl" defaultValue={p.instagramUrl ?? ""} />
            <Input label="Airbnb listing URL" name="airbnbUrl" defaultValue={p.airbnbUrl ?? ""} />
            <Input label="Street address (shown publicly)" name="addressLine" defaultValue={p.addressLine ?? ""} />
            <Input label="Map search text" name="mapQuery" defaultValue={p.mapQuery} required />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Latitude" name="latitude" defaultValue={p.latitude ?? ""} placeholder="verified only" />
              <Input label="Longitude" name="longitude" defaultValue={p.longitude ?? ""} placeholder="verified only" />
            </div>
            <div className="sm:col-span-2">
              <TextArea label="Directions (public)" name="directions" rows={3} defaultValue={p.directions ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <SubmitButton>Save contact details</SubmitButton>
            </div>
          </ActionForm>
        </Card>

        {options.map((o) => (
          <Card key={o.id} title={`${o.name} — rules & description`} className="xl:col-span-2">
            <ActionForm action={updateOption} className="grid gap-3 md:grid-cols-4">
              <input type="hidden" name="optionId" value={o.id} />
              <div className="md:col-span-2">
                <Input label="Name" name="name" defaultValue={o.name} required />
              </div>
              <Input label="Guests in base rate" name="baseGuests" type="number" min={1} defaultValue={o.baseGuests} />
              <Input label="Maximum guests" name="maxGuests" type="number" min={1} defaultValue={o.maxGuests} />
              <Input label="Guests per room" name="guestsPerRoom" type="number" min={1} defaultValue={o.guestsPerRoom} />
              <Input label="Minimum nights" name="minNights" type="number" min={1} defaultValue={o.minNights} />
              <Input label="Maximum nights" name="maxNights" type="number" min={1} defaultValue={o.maxNights} />
              <fieldset className="text-sm">
                <legend className="font-medium">No arrivals on</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DAYS.map((d, i) => (
                    <label key={d} className="flex items-center gap-1">
                      <input type="checkbox" name="closedToArrival" value={i + 1} defaultChecked={o.closedToArrival.includes(i + 1)} className="accent-ink" />
                      {d}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="md:col-span-4">
                <TextArea label="Summary" name="summary" rows={2} defaultValue={o.summary} />
              </div>
              <div className="md:col-span-4">
                <TextArea label="Description (blank line between paragraphs)" name="description" rows={6} defaultValue={o.description} />
              </div>
              <div className="md:col-span-4">
                <SubmitButton>Save accommodation</SubmitButton>
              </div>
            </ActionForm>
          </Card>
        ))}
      </div>
    </>
  );
}

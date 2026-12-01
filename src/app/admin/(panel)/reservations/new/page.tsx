import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Card, Checkbox, Input, PageHeader, Select, TextArea } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { getOptions } from "@/lib/site";
import { createManualReservation } from "../actions";

export default async function NewReservationPage() {
  await requirePermission("reservations.manage");
  const options = await getOptions();
  return (
    <>
      <PageHeader title="New booking" description="Record a phone, WhatsApp or walk-in booking. Availability is checked and dates are locked exactly as for online bookings." />
      <Card>
        <ActionForm action={createManualReservation} className="grid gap-4 md:grid-cols-2">
          <Select label="Accommodation" name="optionSlug" options={options.map((o) => ({ value: o.slug, label: o.name }))} />
          <Select label="Source" name="source" options={[{ value: "phone", label: "Phone / WhatsApp" }, { value: "walk_in", label: "Walk-in" }, { value: "manual", label: "Other" }]} />
          <Input label="Check-in" name="checkIn" type="date" required />
          <Input label="Check-out" name="checkOut" type="date" required />
          <Input label="Adults" name="adults" type="number" min={1} defaultValue={2} required />
          <Input label="Children" name="children" type="number" min={0} defaultValue={0} />
          <Input label="First name" name="firstName" required />
          <Input label="Last name" name="lastName" required />
          <Input label="Email" name="email" type="email" required />
          <Input label="Phone" name="phone" type="tel" required />
          <div className="md:col-span-2">
            <TextArea label="Requests / notes from guest" name="specialRequests" rows={3} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Checkbox label="Confirm immediately" name="confirm" defaultChecked />
            <Checkbox label="Email the guest a confirmation" name="notifyGuest" defaultChecked />
          </div>
          <div className="md:col-span-2">
            <SubmitButton>Create booking</SubmitButton>
          </div>
        </ActionForm>
      </Card>
    </>
  );
}

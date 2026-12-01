import { asc, desc } from "drizzle-orm";
import { db } from "@/db";
import { charges, pricingRules, promotions } from "@/db/schema";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Badge, Card, Empty, Input, PageHeader, Select, Table } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth/session";
import { formatMoney } from "@/lib/booking/money";
import { getOptions } from "@/lib/site";
import { addCharge, addPromotion, addRule, deleteRule, toggleCharge, togglePromotion, toggleRule } from "./actions";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function describeRule(r: typeof pricingRules.$inferSelect): string {
  if (r.kind === "length_of_stay") return `${r.percentOff}% off stays of ${r.minNights}+ nights`;
  const rate = r.nightlyRate === null ? "" : `${formatMoney(r.nightlyRate)} / night`;
  const extra = r.extraGuestFee ? ` · +${formatMoney(r.extraGuestFee)} per extra guest` : "";
  if (r.kind === "weekend") return `${rate}${extra} · ${(r.weekdays ?? []).map((d) => DAYS[d - 1]).join(", ")} nights`;
  if (r.kind === "seasonal") return `${rate}${extra} · ${r.startDate} → ${r.endDate} · priority ${r.priority}`;
  return `${rate}${extra}`;
}

export default async function PricingPage() {
  await requirePermission("pricing.manage");
  const [options, rules, chargeRows, promos] = await Promise.all([
    getOptions(),
    db.select().from(pricingRules).orderBy(asc(pricingRules.kind), desc(pricingRules.priority)),
    db.select().from(charges).orderBy(asc(charges.sortOrder)),
    db.select().from(promotions).orderBy(desc(promotions.createdAt)),
  ]);
  const hasBase = rules.some((r) => r.kind === "base" && r.active);

  return (
    <>
      <PageHeader
        title="Pricing & offers"
        description="Prices are calculated from these rules for every night of a stay: a seasonal rate wins over a weekend rate, which wins over the standard rate. Reservations keep the price they were booked at."
      />
      {!hasBase && (
        <p role="note" className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-950 ring-1 ring-amber-200">
          No active standard rate. Until one is added, the website shows &ldquo;rates on request&rdquo; and every booking arrives as a free reservation request for you to price.
        </p>
      )}

      {options.map((option) => (
        <Card key={option.id} title={`${option.name} — nightly rates`} className="mb-6">
          <p className="mb-4 text-sm text-muted">Rates include {option.baseGuests} guests. Extra guests are charged the per-guest supplement per night.</p>
          {rules.filter((r) => r.optionId === option.id).length === 0 ? (
            <Empty>No rates yet.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8">
              {rules
                .filter((r) => r.optionId === option.id)
                .map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <span>
                      <span className="font-semibold">{r.name}</span> <Badge status={r.active ? "confirmed" : "expired"} label={r.kind.replace(/_/g, " ")} />
                      <span className="block text-muted">{describeRule(r)}</span>
                    </span>
                    <span className="flex gap-2">
                      <ActionForm action={toggleRule}>
                        <input type="hidden" name="id" value={r.id} />
                        <SubmitButton variant="secondary">{r.active ? "Pause" : "Activate"}</SubmitButton>
                      </ActionForm>
                      <ActionForm action={deleteRule} confirm="Delete this rate?">
                        <input type="hidden" name="id" value={r.id} />
                        <SubmitButton variant="danger">Delete</SubmitButton>
                      </ActionForm>
                    </span>
                  </li>
                ))}
            </ul>
          )}
          <details className="mt-5 rounded-xl bg-sand/50 p-4">
            <summary className="cursor-pointer text-sm font-semibold">Add a rate or discount</summary>
            <ActionForm action={addRule} className="mt-4 grid gap-3 md:grid-cols-3" resetOnSuccess>
              <input type="hidden" name="optionId" value={option.id} />
              <Select label="Type" name="kind" options={[{ value: "base", label: "Standard nightly rate" }, { value: "weekend", label: "Weekend rate" }, { value: "seasonal", label: "Seasonal / holiday rate" }, { value: "length_of_stay", label: "Length-of-stay discount" }]} />
              <Input label="Name" name="name" required placeholder="e.g. Christmas 2027" />
              <Input label="Nightly rate (GHS)" name="nightlyRate" inputMode="decimal" hint="Not needed for discounts" />
              <Input label="Extra guest / night (GHS)" name="extraGuestFee" inputMode="decimal" />
              <Input label="Season first night" name="startDate" type="date" />
              <Input label="Season last night" name="endDate" type="date" />
              <fieldset className="text-sm md:col-span-3">
                <legend className="font-medium">Weekend nights</legend>
                <div className="mt-2 flex flex-wrap gap-3">
                  {DAYS.map((d, i) => (
                    <label key={d} className="flex items-center gap-1.5">
                      <input type="checkbox" name="weekdays" value={i + 1} defaultChecked={i === 4 || i === 5} className="accent-ink" /> {d}
                    </label>
                  ))}
                </div>
              </fieldset>
              <Input label="Discount min nights" name="minNights" type="number" min={2} />
              <Input label="Discount %" name="percentOff" type="number" min={1} max={90} />
              <Input label="Priority (seasonal)" name="priority" type="number" defaultValue={0} hint="Higher wins when seasons overlap" />
              <div className="md:col-span-3">
                <SubmitButton>Save rate</SubmitButton>
              </div>
            </ActionForm>
          </details>
        </Card>
      ))}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Fees & taxes">
          {chargeRows.length === 0 ? (
            <Empty>No fees or taxes configured.</Empty>
          ) : (
            <ul className="divide-y divide-ink/8 text-sm">
              {chargeRows.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span>
                    <span className="font-semibold">{c.name}</span> <Badge status={c.active ? "confirmed" : "expired"} label={c.kind} />
                    <span className="block text-muted">{c.basis === "percent" ? `${c.amount / 100}% of ${c.kind === "tax" ? "accommodation + fees" : "accommodation"}` : `${formatMoney(c.amount)} ${c.basis.replace(/_/g, " ")}`}</span>
                  </span>
                  <ActionForm action={toggleCharge}>
                    <input type="hidden" name="id" value={c.id} />
                    <SubmitButton variant="secondary">{c.active ? "Pause" : "Activate"}</SubmitButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addCharge} className="mt-5 grid gap-3 border-t border-ink/10 pt-4 sm:grid-cols-2" resetOnSuccess>
            <Select label="Kind" name="kind" options={[{ value: "fee", label: "Fee" }, { value: "tax", label: "Tax / levy" }]} />
            <Select label="Charged" name="basis" options={[{ value: "per_stay", label: "Once per stay" }, { value: "per_night", label: "Per night" }, { value: "per_guest_per_night", label: "Per guest per night" }, { value: "percent", label: "Percentage" }]} />
            <Input label="Name" name="name" required placeholder="e.g. Cleaning, VAT" />
            <Input label="Amount (GHS or %)" name="amount" inputMode="decimal" required />
            <div className="sm:col-span-2">
              <SubmitButton>Add charge</SubmitButton>
            </div>
          </ActionForm>
        </Card>

        <Card title="Promotion codes">
          {promos.length === 0 ? (
            <Empty>No promotion codes.</Empty>
          ) : (
            <Table head={["Code", "Offer", "Valid", "Used", ""]}>
              {promos.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-semibold">{p.code}</td>
                  <td className="px-4 py-2.5">{p.percentOff ? `${p.percentOff}%` : formatMoney(p.amountOff ?? 0)}{p.minNights ? ` · ${p.minNights}+ nights` : ""}</td>
                  <td className="px-4 py-2.5 text-muted">{p.startsOn ?? "now"} → {p.endsOn ?? "open"}</td>
                  <td className="px-4 py-2.5">{p.redemptions}{p.maxRedemptions ? ` / ${p.maxRedemptions}` : ""}</td>
                  <td className="px-4 py-2.5">
                    <ActionForm action={togglePromotion}>
                      <input type="hidden" name="id" value={p.id} />
                      <SubmitButton variant="secondary">{p.active ? "Pause" : "Activate"}</SubmitButton>
                    </ActionForm>
                  </td>
                </tr>
              ))}
            </Table>
          )}
          <ActionForm action={addPromotion} className="mt-5 grid gap-3 border-t border-ink/10 pt-4 sm:grid-cols-2" resetOnSuccess>
            <Input label="Code" name="code" required placeholder="e.g. RETURNGUEST" />
            <Input label="Description" name="description" placeholder="Shown in the price breakdown" />
            <Input label="% off" name="percentOff" type="number" min={1} max={90} />
            <Input label="or fixed amount off (GHS)" name="amountOff" inputMode="decimal" />
            <Input label="Valid from" name="startsOn" type="date" />
            <Input label="Stays arriving by" name="endsOn" type="date" />
            <Input label="Minimum nights" name="minNights" type="number" min={1} />
            <Input label="Maximum uses" name="maxRedemptions" type="number" min={1} />
            <div className="sm:col-span-2">
              <SubmitButton>Create code</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}

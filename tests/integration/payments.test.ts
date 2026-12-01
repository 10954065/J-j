import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { inventoryNights, payments, reservations } from "@/db/schema";
import { createReservation, expireStaleHolds, type CreateReservationInput } from "@/lib/booking/engine";
import type { PaystackTransaction } from "@/lib/payments/paystack";
import { applyVerifiedTransaction } from "@/lib/payments/service";
import { resetDatabase, seedFixture, type Fixture } from "../support/db";

let fx: Fixture;
const NOW = new Date();
const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const booking = (over: Partial<CreateReservationInput> = {}): CreateReservationInput => ({
  optionSlug: fx.optionSlug,
  checkIn: inDays(20),
  checkOut: inDays(22),
  adults: 2,
  children: 0,
  guest: { firstName: "Pay", lastName: "Test", email: "pay@example.test", phone: "+2330000000" },
  policyVersion: "t",
  paymentsEnabled: true,
  ...over,
});

async function pendingPayment(reservationId: string, amount: number, reference = `REF-${Math.random().toString(36).slice(2)}`) {
  await db.insert(payments).values({ reservationId, provider: "paystack", reference, kind: "deposit", status: "initialized", amount, currency: "GHS" });
  return reference;
}

const tx = (reference: string, amount: number, status: PaystackTransaction["status"] = "success", currency = "GHS"): PaystackTransaction => ({
  id: 1,
  status,
  reference,
  amount,
  currency,
  channel: "mobile_money",
  paid_at: new Date().toISOString(),
  gateway_response: "Approved",
});

beforeEach(async () => {
  await resetDatabase();
  fx = await seedFixture();
});

afterAll(async () => {
  await closeDb();
});

describe("verified payment processing", () => {
  it("confirms the reservation and records the amount exactly once", async () => {
    const r = await createReservation(db, booking(), NOW);
    expect(r.status).toBe("awaiting_payment");
    const ref = await pendingPayment(r.id, r.depositDue!);

    const first = await applyVerifiedTransaction(tx(ref, r.depositDue!), "webhook");
    const second = await applyVerifiedTransaction(tx(ref, r.depositDue!), "callback");
    expect(first).toMatchObject({ kind: "paid", confirmed: true });
    expect(second.kind).toBe("already_processed");

    const [row] = await db.select().from(reservations).where(eq(reservations.id, r.id));
    expect(row.status).toBe("confirmed");
    expect(row.amountPaid).toBe(r.depositDue);
  });

  it("does not confirm on a failed or abandoned payment", async () => {
    const r = await createReservation(db, booking(), NOW);
    const ref = await pendingPayment(r.id, r.depositDue!);
    const outcome = await applyVerifiedTransaction(tx(ref, r.depositDue!, "abandoned"), "callback");
    expect(outcome).toMatchObject({ kind: "not_paid" });
    const [row] = await db.select().from(reservations).where(eq(reservations.id, r.id));
    expect(row.status).toBe("awaiting_payment");
    expect(row.amountPaid).toBe(0);
  });

  it("refuses an underpayment or wrong currency and flags it", async () => {
    const r = await createReservation(db, booking(), NOW);
    const ref = await pendingPayment(r.id, r.depositDue!);
    await applyVerifiedTransaction(tx(ref, r.depositDue! - 100), "webhook");
    const [row] = await db.select().from(reservations).where(eq(reservations.id, r.id));
    expect(row.status).toBe("awaiting_payment");
    expect(row.amountPaid).toBe(0);
    expect(row.needsAttention).toMatch(/mismatch/);
  });

  it("ignores unknown references", async () => {
    expect(await applyVerifiedTransaction(tx("UNKNOWN", 100), "webhook")).toEqual({ kind: "unknown_reference" });
  });

  it("never double-books when payment arrives after the hold expired and the dates were taken", async () => {
    const late = await createReservation(db, booking(), NOW);
    const ref = await pendingPayment(late.id, late.depositDue!);
    await expireStaleHolds(db, new Date(Date.now() + 2 * 3_600_000));
    const other = await createReservation(db, booking({ guest: { firstName: "O", lastName: "O", email: "o@example.test", phone: "1" } }), new Date(Date.now() + 2 * 3_600_000));

    const outcome = await applyVerifiedTransaction(tx(ref, late.depositDue!), "webhook");
    expect(outcome).toMatchObject({ kind: "paid", confirmed: false, needsAttention: true });
    const [row] = await db.select().from(reservations).where(eq(reservations.id, late.id));
    expect(row.status).toBe("expired");
    expect(row.needsAttention).toMatch(/Refund or rebook/);
    const claimed = await db.select().from(inventoryNights).where(eq(inventoryNights.reservationId, other.id));
    expect(claimed.length).toBeGreaterThan(0);
  });
});

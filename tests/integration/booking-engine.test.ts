import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { availabilityBlocks, auditLogs, inventoryNights, reservations } from "@/db/schema";
import {
  checkStay,
  createReservation,
  expireStaleHolds,
  transitionReservation,
  type CreateReservationInput,
} from "@/lib/booking/engine";
import { resetDatabase, seedFixture, type Fixture } from "../support/db";

const NOW = new Date("2027-01-01T09:00:00Z");
let fx: Fixture;

const request = (over: Partial<CreateReservationInput> = {}): CreateReservationInput => ({
  optionSlug: fx.optionSlug,
  checkIn: "2027-01-11",
  checkOut: "2027-01-14",
  adults: 2,
  children: 0,
  guest: { firstName: "Test", lastName: "Guest", email: "guest@example.test", phone: "+233000000000" },
  policyVersion: "test-1",
  paymentsEnabled: true,
  ...over,
});

beforeEach(async () => {
  await resetDatabase();
  fx = await seedFixture();
});

afterAll(async () => {
  await closeDb();
});

describe("availability and pricing", () => {
  it("prices an open stay from configured rules", async () => {
    const result = await checkStay(db, request(), NOW);
    expect(result.available).toBe(true);
    expect(result.quote.priced).toBe(true);
    // 3 weekday nights × 1000.00 + cleaning 150.00
    expect(result.quote.priced && result.quote.snapshot.total).toBe(315_000);
  });

  it("reports unavailable dates once a reservation holds them", async () => {
    await createReservation(db, request(), NOW);
    const result = await checkStay(db, request({ checkIn: "2027-01-13", checkOut: "2027-01-15" }), NOW);
    expect(result.available).toBe(false);
  });

  it("treats a back-to-back stay (checkout day = next check-in) as available", async () => {
    await createReservation(db, request(), NOW);
    const result = await checkStay(db, request({ checkIn: "2027-01-14", checkOut: "2027-01-16" }), NOW);
    expect(result.available).toBe(true);
  });

  it("respects manual and external availability blocks", async () => {
    await db.insert(availabilityBlocks).values({ propertyId: fx.propertyId, startDate: "2027-01-12", endDate: "2027-01-13", type: "external" });
    await expect(createReservation(db, request(), NOW)).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  it("rejects stays that break the option's rules", async () => {
    await expect(createReservation(db, request({ adults: 7 }), NOW)).rejects.toMatchObject({ code: "GUESTS_EXCEEDED" });
    await expect(createReservation(db, request({ checkIn: "2026-12-30" }), NOW)).rejects.toMatchObject({ code: "PAST_DATE" });
  });
});

describe("reservation creation", () => {
  it("creates a payment hold that claims every unit for exclusive-use options", async () => {
    const created = await createReservation(db, request({ adults: 3 }), NOW);
    expect(created.status).toBe("awaiting_payment");
    expect(created.reference).toMatch(/^JJ-[A-Z2-9]{6}$/);
    const claimed = await db.select().from(inventoryNights).where(eq(inventoryNights.reservationId, created.id));
    expect(claimed).toHaveLength(3 /* units */ * 3 /* nights */);
    const [row] = await db.select().from(reservations).where(eq(reservations.id, created.id));
    expect(row.roomsAllocated).toBe(2);
    expect(row.accessTokenHash).not.toContain(created.accessToken);
  });

  it("falls back to a reservation request when online payment is unavailable", async () => {
    const created = await createReservation(db, request({ paymentsEnabled: false }), NOW);
    expect(created.status).toBe("pending");
  });

  it("falls back to a reservation request when the stay cannot be priced", async () => {
    await resetDatabase();
    fx = await seedFixture({ priced: false });
    const created = await createReservation(db, request(), NOW);
    expect(created.status).toBe("pending");
    expect(created.totalAmount).toBeNull();
  });

  it("rejects a duplicate booking for overlapping dates", async () => {
    await createReservation(db, request(), NOW);
    await expect(createReservation(db, request({ checkIn: "2027-01-12", checkOut: "2027-01-13" }), NOW)).rejects.toMatchObject({
      code: "UNAVAILABLE",
    });
  });

  it("allows only one of many concurrent attempts for the same dates", async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, (_, i) =>
        createReservation(db, request({ guest: { firstName: "G", lastName: `${i}`, email: `g${i}@example.test`, phone: "+2330" } }), NOW),
      ),
    );
    const succeeded = attempts.filter((a) => a.status === "fulfilled");
    expect(succeeded).toHaveLength(1);
    const rows = await db.select().from(reservations);
    expect(rows).toHaveLength(1);
  });

  it("allows concurrent attempts for non-overlapping dates", async () => {
    const results = await Promise.all([
      createReservation(db, request({ checkIn: "2027-01-11", checkOut: "2027-01-13" }), NOW),
      createReservation(db, request({ checkIn: "2027-01-13", checkOut: "2027-01-15", guest: { firstName: "B", lastName: "B", email: "b@example.test", phone: "1" } }), NOW),
    ]);
    expect(results.map((r) => r.status)).toEqual(["awaiting_payment", "awaiting_payment"]);
  });

  it("guards inventory at the database level even if application checks are bypassed", async () => {
    const created = await createReservation(db, request(), NOW);
    await expect(
      db.insert(inventoryNights).values({ unitId: fx.unitIds[0], night: "2027-01-12", reservationId: created.id }),
    ).rejects.toThrow();
  });

  it("non-exclusive options only claim the rooms allocated to the party", async () => {
    await resetDatabase();
    fx = await seedFixture({ exclusive: false });
    const first = await createReservation(db, request({ adults: 2 }), NOW);
    expect(first.status).toBe("awaiting_payment");
    // Room 1 is taken, so a second party is allocated Room 1 again (first N units) and must be refused.
    await expect(
      createReservation(db, request({ adults: 1, guest: { firstName: "C", lastName: "C", email: "c@example.test", phone: "1" } }), NOW),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });
});

describe("holds and transitions", () => {
  it("expires stale holds and releases their dates", async () => {
    const created = await createReservation(db, request(), NOW);
    const later = new Date(NOW.getTime() + 31 * 60_000);
    const expired = await expireStaleHolds(db, later);
    expect(expired).toEqual([created.id]);
    const again = await createReservation(db, request({ guest: { firstName: "N", lastName: "N", email: "n@example.test", phone: "1" } }), later);
    expect(again.status).toBe("awaiting_payment");
  });

  it("confirms, checks in and checks out, keeping inventory claimed", async () => {
    const created = await createReservation(db, request(), NOW);
    await transitionReservation(db, created.id, "confirmed", { now: NOW });
    await transitionReservation(db, created.id, "checked_in", { now: NOW });
    const done = await transitionReservation(db, created.id, "checked_out", { now: NOW });
    expect(done.status).toBe("checked_out");
    const claimed = await db.select().from(inventoryNights).where(eq(inventoryNights.reservationId, created.id));
    expect(claimed.length).toBeGreaterThan(0);
  });

  it("cancellation releases inventory and is audited", async () => {
    const created = await createReservation(db, request(), NOW);
    await transitionReservation(db, created.id, "confirmed", { now: NOW });
    await transitionReservation(db, created.id, "cancelled", { reason: "Guest request", now: NOW });
    const claimed = await db.select().from(inventoryNights).where(eq(inventoryNights.reservationId, created.id));
    expect(claimed).toHaveLength(0);
    const logs = await db.select().from(auditLogs).where(and(eq(auditLogs.entityId, created.id), eq(auditLogs.action, "reservation.cancelled")));
    expect(logs).toHaveLength(1);
  });

  it("rejects invalid transitions", async () => {
    const created = await createReservation(db, request(), NOW);
    await expect(transitionReservation(db, created.id, "checked_out", { now: NOW })).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
  });

  it("late confirmation re-claims dates only if they are still free", async () => {
    const created = await createReservation(db, request(), NOW);
    const later = new Date(NOW.getTime() + 60 * 60_000);
    await expireStaleHolds(db, later);
    const confirmed = await transitionReservation(db, created.id, "confirmed", { now: later });
    expect(confirmed.status).toBe("confirmed");

    const other = await createReservation(db, request({ checkIn: "2027-02-01", checkOut: "2027-02-03" }), later);
    const muchLater = new Date(later.getTime() + 60 * 60_000);
    await expireStaleHolds(db, muchLater);
    await createReservation(db, request({ checkIn: "2027-02-01", checkOut: "2027-02-03", guest: { firstName: "Z", lastName: "Z", email: "z@example.test", phone: "1" } }), muchLater);
    await expect(transitionReservation(db, other.id, "confirmed", { now: muchLater })).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });
});

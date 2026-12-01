import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { closeDb, db } from "@/db";
import { availabilityBlocks, calendarIntegrations, calendarSyncLogs, reservations } from "@/db/schema";
import { createReservation } from "@/lib/booking/engine";
import { exportableBlocks, syncIntegration } from "@/lib/ical/sync";
import { resetDatabase, seedFixture, type Fixture } from "../support/db";

const NOW = new Date("2027-01-01T09:00:00Z");
let fx: Fixture;
let integrationId: string;

const feed = (events: { uid: string; start: string; end: string }[]) =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    ...events.flatMap((e) => ["BEGIN:VEVENT", `UID:${e.uid}`, `DTSTART;VALUE=DATE:${e.start.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${e.end.replace(/-/g, "")}`, "SUMMARY:Reserved", "END:VEVENT"]),
    "END:VCALENDAR",
  ].join("\r\n");

beforeEach(async () => {
  await resetDatabase();
  fx = await seedFixture();
  const [row] = await db
    .insert(calendarIntegrations)
    .values({ propertyId: fx.propertyId, optionId: fx.optionId, name: "Airbnb", importUrl: "https://www.airbnb.com/calendar/ical/test.ics", exportToken: "test-export-token-1234567890" })
    .returning({ id: calendarIntegrations.id });
  integrationId = row.id;
});

afterAll(async () => {
  await closeDb();
});

const guest = { firstName: "T", lastName: "G", email: "t@example.test", phone: "+2330000000" };
const direct = (checkIn: string, checkOut: string) =>
  createReservation(db, { optionSlug: fx.optionSlug, checkIn, checkOut, adults: 2, children: 0, guest, policyVersion: "t", paymentsEnabled: false }, NOW);

describe("calendar sync", () => {
  it("imports external bookings as blocks that prevent direct reservations", async () => {
    const result = await syncIntegration(db, integrationId, "test", async () => feed([{ uid: "a", start: "2027-01-12", end: "2027-01-15" }]), NOW);
    expect(result).toMatchObject({ status: "success", created: 1, conflicts: 0 });
    await expect(direct("2027-01-13", "2027-01-14")).rejects.toMatchObject({ code: "UNAVAILABLE" });
  });

  it("updates changed events and removes ones cancelled externally", async () => {
    await syncIntegration(db, integrationId, "test", async () => feed([{ uid: "a", start: "2027-01-12", end: "2027-01-15" }, { uid: "b", start: "2027-02-01", end: "2027-02-03" }]), NOW);
    const second = await syncIntegration(db, integrationId, "test", async () => feed([{ uid: "a", start: "2027-01-12", end: "2027-01-16" }]), NOW);
    expect(second).toMatchObject({ updated: 1, removed: 1, created: 0 });
    const blocks = await db.select().from(availabilityBlocks).where(eq(availabilityBlocks.integrationId, integrationId));
    expect(blocks.map((b) => [b.externalUid, b.endDate])).toEqual([["a", "2027-01-16"]]);
  });

  it("flags — never silently resolves — an overlap with a direct reservation", async () => {
    const created = await direct("2027-01-12", "2027-01-14");
    const result = await syncIntegration(db, integrationId, "test", async () => feed([{ uid: "x", start: "2027-01-13", end: "2027-01-15" }]), NOW);
    expect(result.conflicts).toBe(1);
    const [r] = await db.select().from(reservations).where(eq(reservations.id, created.id));
    expect(r.status).toBe("pending");
    expect(r.needsAttention).toMatch(/Overlaps an external/);
    const [block] = await db.select().from(availabilityBlocks).where(eq(availabilityBlocks.externalUid, "x"));
    expect(block.conflictReservationId).toBe(created.id);
  });

  it("records failures without touching existing blocks", async () => {
    await syncIntegration(db, integrationId, "test", async () => feed([{ uid: "a", start: "2027-01-12", end: "2027-01-15" }]), NOW);
    const failed = await syncIntegration(db, integrationId, "test", async () => {
      throw new Error("HTTP 503");
    }, NOW);
    expect(failed).toMatchObject({ status: "failed", error: "HTTP 503" });
    expect(await db.select().from(availabilityBlocks)).toHaveLength(1);
    const logs = await db.select().from(calendarSyncLogs).where(eq(calendarSyncLogs.integrationId, integrationId));
    expect(logs.map((l) => l.status).sort()).toEqual(["failed", "success"]);
  });

  it("exports direct reservations but never re-exports imported blocks", async () => {
    await syncIntegration(db, integrationId, "test", async () => feed([{ uid: "a", start: "2027-01-20", end: "2027-01-22" }]), NOW);
    const created = await direct("2027-01-12", "2027-01-14");
    const exported = await exportableBlocks(db, NOW);
    expect(exported).toHaveLength(1);
    expect(exported[0]).toMatchObject({ uid: `${created.reference}@jayjordans`, start: "2027-01-12", end: "2027-01-14" });
    expect(JSON.stringify(exported)).not.toContain("t@example.test");
  });
});

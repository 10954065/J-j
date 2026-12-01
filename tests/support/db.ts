import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { db } from "@/db";
import {
  accommodationOptions,
  accommodationUnits,
  charges,
  optionUnits,
  pricingRules,
  properties,
} from "@/db/schema";

/** Drops and recreates the schema, then applies the real migrations. */
export async function resetDatabase(): Promise<void> {
  await db.execute(sql`drop schema if exists public cascade`);
  await db.execute(sql`drop schema if exists drizzle cascade`);
  await db.execute(sql`create schema public`);
  await migrate(db, { migrationsFolder: "./drizzle" });
}

export interface Fixture {
  propertyId: string;
  optionSlug: string;
  optionId: string;
  unitIds: string[];
}

/** A small, clearly synthetic property used only by tests. */
export async function seedFixture(options: { priced?: boolean; exclusive?: boolean } = {}): Promise<Fixture> {
  const [property] = await db
    .insert(properties)
    .values({
      slug: "test-property",
      name: "Test Property",
      locality: "Testville",
      region: "Test Region",
      country: "GH",
      mapQuery: "Testville",
      checkInTime: "14:00",
      checkOutTime: "11:00",
      paymentMode: "deposit",
      depositPercent: 50,
    })
    .returning();
  const units = await db
    .insert(accommodationUnits)
    .values(
      [1, 2, 3].map((n) => ({
        propertyId: property.id,
        code: `R${n}`,
        name: `Room ${n}`,
        bedSummary: "1 double bed",
        sortOrder: n,
      })),
    )
    .returning();
  const [option] = await db
    .insert(accommodationOptions)
    .values({
      propertyId: property.id,
      slug: "whole-house",
      name: "Whole House",
      summary: "Test option",
      description: "Test option",
      baseGuests: 2,
      maxGuests: 6,
      guestsPerRoom: 2,
      minNights: 1,
      maxNights: 14,
      exclusiveUse: options.exclusive ?? true,
    })
    .returning();
  await db.insert(optionUnits).values(units.map((u) => ({ optionId: option.id, unitId: u.id })));
  if (options.priced ?? true) {
    await db.insert(pricingRules).values([
      { optionId: option.id, kind: "base", name: "Standard", nightlyRate: 100_000, extraGuestFee: 20_000 },
      { optionId: option.id, kind: "weekend", name: "Weekend", nightlyRate: 120_000, extraGuestFee: 20_000, weekdays: [5, 6] },
    ]);
    await db.insert(charges).values({ propertyId: property.id, kind: "fee", basis: "per_stay", name: "Cleaning", amount: 15_000 });
  }
  return { propertyId: property.id, optionSlug: option.slug, optionId: option.id, unitIds: units.map((u) => u.id) };
}

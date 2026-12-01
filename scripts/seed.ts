import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import {
  AMENITIES,
  FAQS,
  GALLERY_CATEGORIES,
  GENERIC_ALT,
  KNOWN_ALTS,
  OPTION,
  POLICIES,
  POLICY_VERSION,
  PROPERTY,
  SITE_CONTENT,
  UNITS,
  categoryForFile,
} from "./seed-content";

/**
 * Seeds verified property content. Never seeds prices or reservations.
 * `--demo` additionally adds DEMONSTRATION rates and bookings for local testing only; it refuses
 * to run against a non-local database.
 */

const MEDIA_DIR = "public/media/property";
const MEDIA_SOURCE = "Airbnb listing photo (client-supplied reference). Rights + originals: CLIENT TO CONFIRM.";

function jpegSize(buffer: Buffer): { width: number; height: number } | null {
  let i = 2;
  while (i < buffer.length) {
    if (buffer[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buffer[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) return { height: buffer.readUInt16BE(i + 5), width: buffer.readUInt16BE(i + 7) };
    i += 2 + buffer.readUInt16BE(i + 2);
  }
  return null;
}

type Db = ReturnType<typeof drizzle<typeof schema>>;

async function seedMedia(db: Db, optionId: string): Promise<string | null> {
  const categories = await db.insert(schema.galleryCategories).values(GALLERY_CATEGORIES.map((c, i) => ({ ...c, sortOrder: i }))).returning();
  const categoryId = new Map(categories.map((c) => [c.slug, c.id]));
  const manifest: { file: string }[] = JSON.parse(await readFile(path.join(MEDIA_DIR, "_manifest.json"), "utf8"));

  let coverId: string | null = null;
  const optionMediaRows: { optionId: string; mediaId: string; sortOrder: number }[] = [];
  for (const [index, { file }] of manifest.entries()) {
    const category = categoryForFile(file);
    if (!category) continue; // e.g. laundry — kept on disk, not published
    const size = jpegSize(await readFile(path.join(MEDIA_DIR, file)));
    const known = KNOWN_ALTS[file];
    const [asset] = await db
      .insert(schema.mediaAssets)
      .values({
        url: `/media/property/${file}`,
        width: size?.width,
        height: size?.height,
        alt: known?.alt ?? GENERIC_ALT[category],
        categoryId: categoryId.get(category),
        featured: known?.featured ?? false,
        sortOrder: known ? index : 100 + index,
        sourceNote: MEDIA_SOURCE,
      })
      .returning({ id: schema.mediaAssets.id });
    if (file === "cover-1.jpg") coverId = asset.id;
    if (category === "bedrooms" || category === "living" || category === "pool" || file.startsWith("cover")) {
      optionMediaRows.push({ optionId, mediaId: asset.id, sortOrder: index });
    }
  }
  if (optionMediaRows.length) await db.insert(schema.optionMedia).values(optionMediaRows);
  return coverId;
}

async function seedBase(db: Db): Promise<{ propertyId: string; optionId: string }> {
  const [property] = await db.insert(schema.properties).values(PROPERTY).returning();
  const units = await db
    .insert(schema.accommodationUnits)
    .values(UNITS.map((u, i) => ({ ...u, propertyId: property.id, sortOrder: i })))
    .returning();
  const [option] = await db.insert(schema.accommodationOptions).values({ ...OPTION, propertyId: property.id }).returning();
  await db.insert(schema.optionUnits).values(units.map((u) => ({ optionId: option.id, unitId: u.id })));
  await db.insert(schema.amenities).values(AMENITIES.map((a, i) => ({ ...a, propertyId: property.id, sortOrder: i })));

  const coverId = await seedMedia(db, option.id);
  if (coverId) await db.update(schema.accommodationOptions).set({ coverMediaId: coverId }).where(eq(schema.accommodationOptions.id, option.id));

  await db.insert(schema.siteContent).values(Object.entries(SITE_CONTENT).map(([key, value]) => ({ key, value })));
  await db.insert(schema.faqs).values(FAQS.map((f, i) => ({ ...f, sortOrder: i })));
  await db.insert(schema.policies).values(POLICIES.map((p) => ({ ...p, version: POLICY_VERSION, draft: true })));
  await db.insert(schema.calendarIntegrations).values({
    propertyId: property.id,
    optionId: option.id,
    name: "Airbnb — The Residence",
    provider: "airbnb",
    exportToken: randomBytes(24).toString("base64url"),
    active: false,
  });
  return { propertyId: property.id, optionId: option.id };
}

async function seedDemo(db: Db, propertyId: string, optionId: string): Promise<void> {
  const DEMO = "DEMO RATE — replace before launch";
  await db.insert(schema.pricingRules).values([
    { optionId, kind: "base", name: `Standard (${DEMO})`, nightlyRate: 120_000, extraGuestFee: 25_000 },
    { optionId, kind: "weekend", name: `Weekend (${DEMO})`, nightlyRate: 140_000, extraGuestFee: 25_000, weekdays: [5, 6] },
  ]);
  await db.insert(schema.charges).values({ propertyId, kind: "fee", basis: "per_stay", name: `Cleaning (${DEMO})`, amount: 20_000 });
  await db.update(schema.properties).set({ paymentMode: "deposit" }).where(eq(schema.properties.id, propertyId));
  process.stdout.write("Demo rates added (clearly labelled). No demo reservations are created — make test bookings through the site.\n");
}

function assertLocal(url: string): void {
  const host = new URL(url).hostname;
  if (!["localhost", "127.0.0.1", "::1"].includes(host) && !process.argv.includes("--force")) {
    throw new Error(`Refusing to seed demonstration data into non-local database host "${host}".`);
  }
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const demo = process.argv.includes("--demo");
  if (demo) assertLocal(url);

  const client = postgres(url, { max: 1, onnotice: () => undefined });
  const db = drizzle(client, { schema });
  try {
    const [existing] = await db.select({ id: schema.properties.id }).from(schema.properties).where(eq(schema.properties.slug, PROPERTY.slug));
    let ids: { propertyId: string; optionId: string };
    if (existing) {
      const [option] = await db.select({ id: schema.accommodationOptions.id }).from(schema.accommodationOptions).where(eq(schema.accommodationOptions.slug, OPTION.slug));
      ids = { propertyId: existing.id, optionId: option.id };
      process.stdout.write("Property content already present — skipping base seed.\n");
    } else {
      ids = await db.transaction(async (tx) => seedBase(tx as unknown as Db));
      process.stdout.write("Verified property content seeded.\n");
    }
    if (demo) {
      const rules = await db.select({ id: schema.pricingRules.id }).from(schema.pricingRules).where(eq(schema.pricingRules.optionId, ids.optionId));
      if (rules.length === 0) await seedDemo(db, ids.propertyId, ids.optionId);
      else process.stdout.write("Rates already configured — demo rates not added.\n");
    }
  } finally {
    await client.end();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});

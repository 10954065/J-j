"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { accommodationOptions, properties } from "@/db/schema";
import { fail, ok, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { safeExternalUrl } from "@/lib/contact";
import { SITE_TAG } from "@/lib/site";

const bookingSchema = z.object({
  paymentMode: z.enum(["request", "deposit", "full"]),
  depositPercent: z.coerce.number().int().min(10).max(100),
  paymentHoldMinutes: z.coerce.number().int().min(10).max(1440),
  requestHoldHours: z.coerce.number().int().min(1).max(168),
  minLeadDays: z.coerce.number().int().min(0).max(60),
  maxAdvanceDays: z.coerce.number().int().min(30).max(730),
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function updateBookingSettings(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings.manage");
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the settings.");
  const propertyId = str(formData, "propertyId");
  await db.update(properties).set({ ...parsed.data, updatedAt: new Date() }).where(eq(properties.id, propertyId));
  await audit(user, "settings.booking", "property", propertyId, parsed.data);
  updateTag(SITE_TAG);
  return ok("Booking settings saved.");
}

const contactSchema = z.object({
  phone: z.string().trim().max(40),
  whatsapp: z.string().trim().max(40),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email")]),
  instagramUrl: z.string().trim().max(200),
  airbnbUrl: z.string().trim().max(300),
  addressLine: z.string().trim().max(200),
  mapQuery: z.string().trim().min(2).max(200),
  latitude: z.union([z.literal(""), z.string().regex(/^-?\d{1,2}\.\d+$/, "Latitude like 5.85")]),
  longitude: z.union([z.literal(""), z.string().regex(/^-?\d{1,3}\.\d+$/, "Longitude like -0.17")]),
  directions: z.string().trim().max(1000),
});

export async function updateContactSettings(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings.manage");
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details.");
  const d = parsed.data;
  for (const url of [d.instagramUrl, d.airbnbUrl]) if (url && !safeExternalUrl(url)) return fail("Links must start with https://");
  const nullIfEmpty = (v: string) => (v === "" ? null : v);
  const propertyId = str(formData, "propertyId");
  await db
    .update(properties)
    .set({
      phone: nullIfEmpty(d.phone),
      whatsapp: nullIfEmpty(d.whatsapp),
      email: nullIfEmpty(d.email),
      instagramUrl: nullIfEmpty(d.instagramUrl),
      airbnbUrl: nullIfEmpty(d.airbnbUrl),
      addressLine: nullIfEmpty(d.addressLine),
      mapQuery: d.mapQuery,
      latitude: nullIfEmpty(d.latitude),
      longitude: nullIfEmpty(d.longitude),
      directions: nullIfEmpty(d.directions),
      updatedAt: new Date(),
    })
    .where(eq(properties.id, propertyId));
  await audit(user, "settings.contact", "property", propertyId);
  updateTag(SITE_TAG);
  return ok("Contact and location details saved.");
}

const optionSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    summary: z.string().trim().min(10).max(600),
    description: z.string().trim().min(10).max(4000),
    baseGuests: z.coerce.number().int().min(1).max(50),
    maxGuests: z.coerce.number().int().min(1).max(50),
    guestsPerRoom: z.coerce.number().int().min(1).max(10),
    minNights: z.coerce.number().int().min(1).max(60),
    maxNights: z.coerce.number().int().min(1).max(365),
  })
  .refine((v) => v.baseGuests <= v.maxGuests, "Base guests cannot exceed the maximum")
  .refine((v) => v.minNights <= v.maxNights, "Minimum stay cannot exceed the maximum");

export async function updateOption(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings.manage");
  const parsed = optionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the details.");
  const closedToArrival = formData.getAll("closedToArrival").map(Number).filter((d) => d >= 1 && d <= 7);
  const id = str(formData, "optionId");
  await db.update(accommodationOptions).set({ ...parsed.data, closedToArrival }).where(eq(accommodationOptions.id, id));
  await audit(user, "settings.option", "accommodation_option", id, { ...parsed.data, closedToArrival });
  updateTag(SITE_TAG);
  return ok("Accommodation rules saved.");
}

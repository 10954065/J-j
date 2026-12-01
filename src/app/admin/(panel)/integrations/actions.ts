"use server";

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { calendarIntegrations, properties } from "@/db/schema";
import { fail, ok, optional, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { isAllowedFeedUrl, syncIntegration } from "@/lib/ical/sync";

export async function saveIntegration(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("integrations.manage");
  const id = str(formData, "id");
  const importUrl = optional(formData, "importUrl");
  if (importUrl && !isAllowedFeedUrl(importUrl)) return fail("Paste the full https:// calendar link from Airbnb.");
  const interval = Math.min(1440, Math.max(15, Number(str(formData, "syncIntervalMinutes")) || 60));
  const values = { name: str(formData, "name") || "External calendar", importUrl, syncIntervalMinutes: interval, active: formData.get("active") === "on" };
  if (id) {
    await db.update(calendarIntegrations).set(values).where(eq(calendarIntegrations.id, id));
  } else {
    const [property] = await db.select({ id: properties.id }).from(properties).limit(1);
    await db.insert(calendarIntegrations).values({ ...values, propertyId: property.id, exportToken: randomBytes(24).toString("base64url") });
  }
  // Never write the private feed URL into the audit log.
  await audit(user, id ? "integration.update" : "integration.create", "calendar_integration", id || null, { name: values.name, active: values.active, hasImportUrl: Boolean(importUrl) });
  return ok("Saved.");
}

export async function runSync(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("integrations.manage");
  const id = str(formData, "id");
  const result = await syncIntegration(db, id, `manual:${user.email}`);
  await audit(user, "integration.sync", "calendar_integration", id, { status: result.status });
  if (result.status === "failed") return fail(`Sync failed: ${result.error}`);
  return ok(
    `Synced: ${result.eventsFound} upcoming events · ${result.created} added · ${result.updated} changed · ${result.removed} removed${result.conflicts ? ` · ${result.conflicts} CONFLICT(S) need attention` : ""}.`,
  );
}

export async function rotateExportToken(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("integrations.manage");
  const id = str(formData, "id");
  await db.update(calendarIntegrations).set({ exportToken: randomBytes(24).toString("base64url") }).where(eq(calendarIntegrations.id, id));
  await audit(user, "integration.rotate_export", "calendar_integration", id);
  return ok("New export link created. Update it in Airbnb — the old link no longer works.");
}

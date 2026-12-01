"use server";

import { and, eq, gt, inArray, lt } from "drizzle-orm";
import { db } from "@/db";
import { availabilityBlocks, properties, reservations } from "@/db/schema";
import { fail, ok, optional, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { addDays, isIsoDate } from "@/lib/booking/dates";
import { ACTIVE_STATUSES, lockProperty } from "@/lib/booking/engine";

/** Blocks nights `from`..`to` inclusive. Refuses to overlap an active reservation. */
export async function addBlock(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("calendar.manage");
  const from = str(formData, "from");
  const to = str(formData, "to");
  const type = str(formData, "type") === "maintenance" ? "maintenance" : "manual";
  if (!isIsoDate(from) || !isIsoDate(to) || to < from) return fail("Choose a valid first and last night.");
  const endDate = addDays(to, 1);

  const result = await db.transaction(async (tx) => {
    const [property] = await tx.select({ id: properties.id }).from(properties).limit(1);
    await lockProperty(tx, property.id);
    const clash = await tx
      .select({ reference: reservations.reference })
      .from(reservations)
      .where(and(inArray(reservations.status, ACTIVE_STATUSES), lt(reservations.checkIn, endDate), gt(reservations.checkOut, from)))
      .limit(3);
    if (clash.length) return { clash: clash.map((c) => c.reference) };
    const [block] = await tx
      .insert(availabilityBlocks)
      .values({ propertyId: property.id, startDate: from, endDate, type, reason: optional(formData, "reason"), createdBy: user.id })
      .returning({ id: availabilityBlocks.id });
    return { id: block.id };
  });
  if (result.clash) return fail(`These dates overlap reservation ${result.clash.join(", ")}. Cancel or move it first.`);
  await audit(user, "calendar.block_add", "availability_block", result.id ?? null, { from, to, type });
  return ok("Dates blocked.");
}

export async function removeBlock(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("calendar.manage");
  const id = str(formData, "id");
  const [block] = await db.delete(availabilityBlocks).where(eq(availabilityBlocks.id, id)).returning();
  if (!block) return fail("Block not found.");
  await audit(user, "calendar.block_remove", "availability_block", id, { start: block.startDate, end: block.endDate, type: block.type });
  return ok(block.type === "external" ? "Removed. It will return at the next sync if it is still in the external calendar." : "Block removed.");
}

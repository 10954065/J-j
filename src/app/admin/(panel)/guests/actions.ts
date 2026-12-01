"use server";

import { and, eq, inArray } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { guests, reservationGuests, reservations } from "@/db/schema";
import { fail, ok, optional, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";

export async function updateGuestNotes(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("guests.view");
  const id = str(formData, "id");
  const notes = optional(formData, "notes");
  if (notes && notes.length > 3000) return fail("Notes are too long.");
  await db.update(guests).set({ notes, updatedAt: new Date() }).where(eq(guests.id, id));
  await audit(user, "guest.notes", "guest", id);
  return ok("Saved.");
}

/** Right-to-erasure: replaces personal fields, keeps financial records intact. */
export async function anonymiseGuest(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("settings.manage");
  const id = str(formData, "id");
  const active = await db
    .select({ id: reservations.id })
    .from(reservations)
    .where(and(eq(reservations.guestId, id), inArray(reservations.status, ["pending", "awaiting_payment", "confirmed", "checked_in"])))
    .limit(1);
  if (active.length) return fail("This guest has an active reservation.");
  await db.transaction(async (tx) => {
    await tx
      .update(guests)
      .set({ firstName: "Erased", lastName: "Guest", email: `erased-${id}@invalid.local`, phone: null, country: null, notes: null, marketingConsent: false, updatedAt: new Date() })
      .where(eq(guests.id, id));
    const ids = (await tx.select({ id: reservations.id }).from(reservations).where(eq(reservations.guestId, id))).map((r) => r.id);
    if (ids.length) {
      await tx.update(reservationGuests).set({ fullName: "Erased Guest" }).where(inArray(reservationGuests.reservationId, ids));
      await tx.update(reservations).set({ specialRequests: null, arrivalTime: null }).where(inArray(reservations.id, ids));
    }
  });
  await audit(user, "guest.erase", "guest", id);
  redirect("/admin/guests");
}

"use server";

import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { guests, reservations } from "@/db/schema";
import { grantBookingAccess } from "@/lib/booking/access";
import { clientIp, rateLimit } from "@/lib/security/request";

export type LookupState = { error: string | null };

const schema = z.object({
  reference: z.string().trim().toUpperCase().regex(/^JJ-[A-Z0-9]{6}$/),
  email: z.string().trim().toLowerCase().email(),
});

const GENERIC_ERROR = "We could not find a booking with those details. Please check and try again, or contact us.";

export async function lookupBooking(_prev: LookupState, formData: FormData): Promise<LookupState> {
  if (!(await rateLimit("lookup", clientIp(await headers()), 10, 900))) {
    return { error: "Too many attempts. Please wait a few minutes and try again." };
  }
  const parsed = schema.safeParse({ reference: formData.get("reference"), email: formData.get("email") });
  if (!parsed.success) return { error: GENERIC_ERROR };

  const [match] = await db
    .select({ reference: reservations.reference })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .where(and(eq(reservations.reference, parsed.data.reference), sql`lower(${guests.email}) = ${parsed.data.email}`));
  // Same message whether the reference or the email is wrong — no account enumeration.
  if (!match) return { error: GENERIC_ERROR };

  await grantBookingAccess(match.reference);
  redirect(`/booking/${match.reference}`);
}

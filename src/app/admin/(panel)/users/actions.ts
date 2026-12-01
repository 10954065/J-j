"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { fail, ok, str, type ActionResult } from "@/lib/admin/result";
import { audit, hashPassword, requirePermission, revokeUserSessions } from "@/lib/auth/session";
import { isUniqueViolation } from "@/lib/booking/engine";

const ROLES = ["super_admin", "property_manager", "reservation_manager", "content_manager"] as const;
const password = z.string().min(12, "Passwords need at least 12 characters").max(200);

export async function createUser(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const actor = await requirePermission("users.manage");
  const parsed = z
    .object({ name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(), role: z.enum(ROLES), password })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Please check the form.");
  try {
    const [row] = await db
      .insert(users)
      .values({ name: parsed.data.name, email: parsed.data.email, role: parsed.data.role, passwordHash: await hashPassword(parsed.data.password) })
      .returning({ id: users.id });
    await audit(actor, "user.create", "user", row.id, { email: parsed.data.email, role: parsed.data.role });
    return ok(`Account created for ${parsed.data.email}. Share the password securely and ask them to change it.`);
  } catch (error) {
    if (isUniqueViolation(error)) return fail("An account with that email already exists.");
    throw error;
  }
}

async function otherActiveSuperAdmins(excludeId: string): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.role, "super_admin"), eq(users.active, true), ne(users.id, excludeId)));
  return row.n;
}

export async function updateUser(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const actor = await requirePermission("users.manage");
  const id = str(formData, "id");
  const role = str(formData, "role") as (typeof ROLES)[number];
  const active = formData.get("active") === "on";
  if (!ROLES.includes(role)) return fail("Choose a role.");
  const [target] = await db.select().from(users).where(eq(users.id, id));
  if (!target) return fail("User not found.");
  const losingSuper = target.role === "super_admin" && (role !== "super_admin" || !active);
  if (losingSuper && (await otherActiveSuperAdmins(id)) === 0) return fail("Keep at least one active super administrator.");
  await db.update(users).set({ role, active }).where(eq(users.id, id));
  if (role !== target.role || !active) await revokeUserSessions(id);
  await audit(actor, "user.update", "user", id, { role, active });
  return ok("Saved.");
}

export async function resetPassword(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const actor = await requirePermission("users.manage");
  const parsed = password.safeParse(formData.get("password"));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid password.");
  const id = str(formData, "id");
  await db.update(users).set({ passwordHash: await hashPassword(parsed.data) }).where(eq(users.id, id));
  await revokeUserSessions(id);
  await audit(actor, "user.password_reset", "user", id);
  return ok("Password changed and existing sessions signed out.");
}

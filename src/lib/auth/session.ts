import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { auditLogs, sessions, users } from "@/db/schema";
import { can, type Permission, type Role } from "./permissions";

export const SESSION_COOKIE = "jj_admin";
const SESSION_HOURS = 12;
/** Verifying against a fixed hash keeps response time similar for unknown emails. */
let dummyHash: Promise<string> | null = null;

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

function digest(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return hash(password);
}

export async function verifyCredentials(email: string, password: string): Promise<AdminUser | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`)
    .limit(1);
  if (!user || !user.active) {
    dummyHash ??= hash("timing-equaliser-password");
    await verify(await dummyHash, password).catch(() => false);
    return null;
  }
  const ok = await verify(user.passwordHash, password).catch(() => false);
  return ok ? { id: user.id, name: user.name, email: user.email, role: user.role } : null;
}

export async function createSession(userId: string, userAgent: string | null): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3_600_000);
  await db.insert(sessions).values({ id: digest(token), userId, expiresAt, userAgent: userAgent?.slice(0, 200) ?? null });
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, userId));
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, digest(token)));
  store.delete(SESSION_COOKIE);
}

/** Revokes every session for a user (deactivation, role or password change). */
export async function revokeUserSessions(userId: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

/** The signed-in administrator for this request, or null. Deduplicated per render. */
export const currentUser = cache(async (): Promise<AdminUser | null> => {
  // Admin screens are always request-time: never prerender anything behind the session check.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db
    .select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, digest(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  if (!row || !row.active) return null;
  return { id: row.id, name: row.name, email: row.email, role: row.role };
});

/** Server-side gate for every admin page and action. */
export async function requirePermission(permission: Permission): Promise<AdminUser> {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, permission)) redirect("/admin?denied=1");
  return user;
}

export async function audit(user: AdminUser | null, action: string, entity: string, entityId: string | null, details?: Record<string, unknown>): Promise<void> {
  await db.insert(auditLogs).values({ userId: user?.id ?? null, action, entity, entityId, details: details ?? null });
}

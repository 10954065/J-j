import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { env } from "@/env";

/** Client IP as reported by the platform proxy. Only used hashed, never stored raw. */
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function hashIdentifier(value: string): string {
  return createHash("sha256").update(`${env().SESSION_SECRET}:${value}`).digest("hex").slice(0, 32);
}

/**
 * Fixed-window rate limiter stored in Postgres so limits hold across serverless instances.
 * Returns true when the request is allowed.
 */
export async function rateLimit(bucket: string, identifier: string, limit: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${hashIdentifier(identifier)}`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart: new Date(), count: 1 })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${rateLimits.windowStart} < now() - make_interval(secs => ${windowSeconds}) then 1 else ${rateLimits.count} + 1 end`,
        windowStart: sql`case when ${rateLimits.windowStart} < now() - make_interval(secs => ${windowSeconds}) then now() else ${rateLimits.windowStart} end`,
      },
    })
    .returning({ count: rateLimits.count });
  return row.count <= limit;
}

/**
 * CSRF defence for JSON endpoints: browsers always send Origin on cross-site POSTs,
 * so we require it to match this site. (Server Actions have Next.js's own origin check.)
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/* ───────────── Signed values (booking access cookies) ───────────── */

export function sign(value: string): string {
  const mac = createHmac("sha256", env().SESSION_SECRET).update(value).digest("base64url");
  return `${value}.${mac}`;
}

export function verifySigned(signed: string | undefined): string | null {
  if (!signed) return null;
  const index = signed.lastIndexOf(".");
  if (index <= 0) return null;
  const value = signed.slice(0, index);
  const expected = Buffer.from(sign(value).slice(index + 1));
  const actual = Buffer.from(signed.slice(index + 1));
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? value : null;
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "cache-control": "no-store" } });
}

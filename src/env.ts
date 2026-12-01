import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once at first use.
 * Optional integrations (Paystack, Resend, Blob) degrade gracefully when unset:
 * the platform falls back to reservation-request mode / logged notifications.
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  SITE_URL: z.string().url().default("http://localhost:3000"),

  PAYSTACK_SECRET_KEY: z.string().startsWith("sk_").optional(),
  PAYSTACK_PUBLIC_KEY: z.string().startsWith("pk_").optional(),

  RESEND_API_KEY: z.string().startsWith("re_").optional(),
  EMAIL_FROM: z.string().default("Jay Jordans Apartments <reservations@example.com>"),
  EMAIL_ADMIN_NOTIFY: z.string().email().optional(),

  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  CRON_SECRET: z.string().min(16).optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(stripEmpty(process.env));
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment configuration — ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** Treat empty strings as unset so optional integrations can be blanked in .env files. */
function stripEmpty(source: NodeJS.ProcessEnv): Record<string, string> {
  return Object.fromEntries(
    Object.entries(source).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
}

export const integrations = {
  paystack: () => Boolean(env().PAYSTACK_SECRET_KEY),
  email: () => Boolean(env().RESEND_API_KEY),
  blob: () => Boolean(env().BLOB_READ_WRITE_TOKEN),
};

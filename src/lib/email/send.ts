import "server-only";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { env } from "@/env";
import type { RenderedEmail, TemplateName } from "./templates";

/**
 * Sends a transactional email through Resend and records the outcome. When no API key is
 * configured the message is recorded as "skipped" (visible in the admin) rather than lost.
 * Never throws — communication failures must not undo a booking.
 */
export async function sendEmail(input: { to: string; template: TemplateName; email: RenderedEmail; reservationId?: string | null; replyTo?: string | null }): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM } = env();
  const base = { reservationId: input.reservationId ?? null, template: input.template, recipient: input.to, subject: input.email.subject };
  if (!RESEND_API_KEY) {
    await db.insert(notifications).values({ ...base, status: "skipped", error: "Email provider not configured" });
    return;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [input.to],
        subject: input.email.subject,
        html: input.email.html,
        text: input.email.text,
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
    await db.insert(notifications).values({
      ...base,
      status: response.ok ? "sent" : "failed",
      providerId: body.id ?? null,
      error: response.ok ? null : (body.message ?? `HTTP ${response.status}`),
    });
  } catch (error) {
    await db.insert(notifications).values({ ...base, status: "failed", error: error instanceof Error ? error.message : "Unknown error" });
  }
}

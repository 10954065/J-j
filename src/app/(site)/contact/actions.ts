"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { contactEnquiries } from "@/db/schema";
import { env } from "@/env";
import { sendEmail } from "@/lib/email/send";
import { renderEnquiryEmail } from "@/lib/email/templates";
import { clientIp, rateLimit } from "@/lib/security/request";
import { getProperty } from "@/lib/site";

export type EnquiryState = { status: "idle" | "sent" | "error"; message: string | null; fieldErrors?: Record<string, string> };

const optionalDate = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).optional();

const schema = z.object({
  name: z.string().trim().min(2, "Please tell us your name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(200),
  phone: z.string().trim().max(40).optional(),
  message: z.string().trim().min(10, "Please include a short message").max(3000),
  checkIn: optionalDate,
  checkOut: optionalDate,
  guests: z.union([z.literal(""), z.coerce.number().int().min(1).max(50)]).optional(),
  website: z.string().max(0).optional(),
});

export async function submitEnquiry(_prev: EnquiryState, formData: FormData): Promise<EnquiryState> {
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { status: "error", message: "Please check the highlighted fields.", fieldErrors };
  }
  if (!(await rateLimit("enquiry", clientIp(await headers()), 5, 3600))) {
    return { status: "error", message: "We have received several messages from you — please wait a little or contact us by phone." };
  }
  const data = parsed.data;
  const guests = typeof data.guests === "number" ? data.guests : null;
  await db.insert(contactEnquiries).values({
    name: data.name,
    email: data.email,
    phone: data.phone || null,
    message: data.message,
    checkIn: data.checkIn || null,
    checkOut: data.checkOut || null,
    guests,
  });

  const property = await getProperty();
  const to = env().EMAIL_ADMIN_NOTIFY ?? property.email;
  if (to) {
    await sendEmail({
      to,
      template: "admin_new_enquiry",
      email: renderEnquiryEmail({
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        message: data.message,
        dates: data.checkIn && data.checkOut ? `${data.checkIn} to ${data.checkOut}` : null,
        guests,
      }),
      replyTo: data.email,
    });
  }
  return { status: "sent", message: "Thank you — your message has reached our team. We will reply by email." };
}

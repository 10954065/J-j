import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");

export const staySchema = z.object({
  optionSlug: z.string().min(1).max(80),
  checkIn: isoDate,
  checkOut: isoDate,
  adults: z.coerce.number().int().min(1).max(50),
  children: z.coerce.number().int().min(0).max(50).default(0),
  promoCode: z.string().trim().max(40).optional().nullable(),
});

export const reservationSchema = staySchema.extend({
  guest: z.object({
    firstName: z.string().trim().min(1, "First name is required").max(80),
    lastName: z.string().trim().min(1, "Last name is required").max(80),
    email: z.string().trim().email("Enter a valid email address").max(200),
    phone: z.string().trim().min(7, "Enter a phone number we can reach you on").max(40).regex(/^[+\d\s()-]+$/, "Use digits, spaces and + only"),
    country: z.string().trim().max(80).optional().nullable(),
    marketingConsent: z.boolean().optional(),
  }),
  arrivalTime: z.string().trim().max(40).optional().nullable(),
  specialRequests: z.string().trim().max(1500).optional().nullable(),
  acceptPolicies: z.literal(true, { message: "Please accept the booking terms and cancellation policy" }),
  /** Honeypot — humans never see or fill this field. */
  website: z.string().max(0).optional(),
});

export type StayRequestBody = z.infer<typeof staySchema>;
export type ReservationRequestBody = z.infer<typeof reservationSchema>;

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the details you entered.";
}

import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { sign, verifySigned } from "@/lib/security/request";
import { hashToken } from "./engine";

const COOKIE_PREFIX = "jj_booking_";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

export function tokenMatches(token: string | undefined | null, storedHash: string): boolean {
  if (!token) return false;
  const a = Buffer.from(hashToken(token));
  const b = Buffer.from(storedHash);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Remembers on this device that the visitor may view a reservation (no personal data in the cookie). */
export async function grantBookingAccess(reference: string): Promise<void> {
  const store = await cookies();
  store.set(`${COOKIE_PREFIX}${reference}`, sign(`${reference}:${Date.now()}`), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/booking",
    maxAge: COOKIE_MAX_AGE,
  });
}

export async function hasBookingAccess(reference: string): Promise<boolean> {
  const store = await cookies();
  const value = verifySigned(store.get(`${COOKIE_PREFIX}${reference}`)?.value);
  return Boolean(value?.startsWith(`${reference}:`));
}

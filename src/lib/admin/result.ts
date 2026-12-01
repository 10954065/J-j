import { z } from "zod";
import { isBookingError } from "@/lib/booking/errors";

export type ActionResult = { ok: boolean; message: string | null };

export const ok = (message: string): ActionResult => ({ ok: true, message });
export const fail = (message: string): ActionResult => ({ ok: false, message });

/** Turns expected errors into user-facing messages; unexpected errors are rethrown to the error boundary. */
export function failFrom(error: unknown): ActionResult {
  if (isBookingError(error)) return fail(error.message);
  if (error instanceof z.ZodError) return fail(error.issues[0]?.message ?? "Please check the form.");
  throw error;
}

/** Major-currency text input ("1,250.50") → minor units. Empty → null. */
export function parseMoney(value: FormDataEntryValue | null): number | null {
  if (value === null || String(value).trim() === "") return null;
  const n = Number(String(value).replace(/[,\s]/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new z.ZodError([{ code: "custom", path: [], message: "Enter a valid amount", input: value }]);
  return Math.round(n * 100);
}

export function str(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "").trim();
}

export function optional(formData: FormData, key: string): string | null {
  const v = str(formData, key);
  return v === "" ? null : v;
}

export function bool(formData: FormData, key: string): boolean {
  return formData.get(key) === "on" || formData.get(key) === "true";
}

/** Minor units → plain "1250.50" for form defaults. */
export function moneyInput(minor: number | null | undefined): string {
  return minor === null || minor === undefined ? "" : (minor / 100).toFixed(2).replace(/\.00$/, "");
}

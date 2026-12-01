"use server";

import { eq } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db } from "@/db";
import { charges, pricingRules, promotions, properties } from "@/db/schema";
import { fail, failFrom, ok, optional, parseMoney, str, type ActionResult } from "@/lib/admin/result";
import { audit, requirePermission } from "@/lib/auth/session";
import { isIsoDate } from "@/lib/booking/dates";
import { isUniqueViolation } from "@/lib/booking/engine";
import { SITE_TAG } from "@/lib/site";

const KINDS = ["base", "weekend", "seasonal", "length_of_stay"] as const;
type Kind = (typeof KINDS)[number];

export async function addRule(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  try {
    const kind = str(formData, "kind") as Kind;
    if (!KINDS.includes(kind)) return fail("Choose a rule type.");
    const name = str(formData, "name");
    if (!name) return fail("Give the rule a name.");
    const nightlyRate = parseMoney(formData.get("nightlyRate"));
    const extraGuestFee = parseMoney(formData.get("extraGuestFee")) ?? 0;
    const weekdays = formData.getAll("weekdays").map(Number).filter((d) => d >= 1 && d <= 7);
    const startDate = optional(formData, "startDate");
    const endDate = optional(formData, "endDate");
    const minNights = Number(str(formData, "minNights")) || null;
    const percentOff = Number(str(formData, "percentOff")) || null;

    if (kind !== "length_of_stay" && !nightlyRate) return fail("Enter the nightly rate.");
    if (kind === "weekend" && weekdays.length === 0) return fail("Choose the weekend nights.");
    if (kind === "seasonal" && (!startDate || !endDate || !isIsoDate(startDate) || !isIsoDate(endDate) || endDate < startDate)) {
      return fail("Choose the season's first and last night.");
    }
    if (kind === "length_of_stay" && (!minNights || !percentOff || percentOff > 90)) return fail("Enter the minimum nights and a discount between 1 and 90%.");

    const [rule] = await db
      .insert(pricingRules)
      .values({
        optionId: str(formData, "optionId"),
        kind,
        name,
        nightlyRate: kind === "length_of_stay" ? null : nightlyRate,
        extraGuestFee,
        weekdays: kind === "weekend" ? weekdays : null,
        startDate: kind === "seasonal" ? startDate : null,
        endDate: kind === "seasonal" ? endDate : null,
        minNights: kind === "length_of_stay" ? minNights : null,
        percentOff: kind === "length_of_stay" ? percentOff : null,
        priority: Number(str(formData, "priority")) || 0,
      })
      .returning({ id: pricingRules.id });
    await audit(user, "pricing.rule_add", "pricing_rule", rule.id, { kind, name, nightlyRate });
    updateTag(SITE_TAG);
    return ok("Rate saved.");
  } catch (error) {
    return failFrom(error);
  }
}

export async function toggleRule(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  const id = str(formData, "id");
  const [rule] = await db.select({ active: pricingRules.active }).from(pricingRules).where(eq(pricingRules.id, id));
  if (!rule) return fail("Rule not found.");
  await db.update(pricingRules).set({ active: !rule.active }).where(eq(pricingRules.id, id));
  await audit(user, rule.active ? "pricing.rule_disable" : "pricing.rule_enable", "pricing_rule", id);
  updateTag(SITE_TAG);
  return ok(rule.active ? "Rate paused." : "Rate active.");
}

export async function deleteRule(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  const id = str(formData, "id");
  await db.delete(pricingRules).where(eq(pricingRules.id, id));
  await audit(user, "pricing.rule_delete", "pricing_rule", id);
  updateTag(SITE_TAG);
  return ok("Rate deleted. Existing reservations keep the price they were booked at.");
}

export async function addCharge(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  try {
    const kind = str(formData, "kind") === "tax" ? "tax" : "fee";
    const basis = str(formData, "basis") as "per_stay" | "per_night" | "per_guest_per_night" | "percent";
    if (!["per_stay", "per_night", "per_guest_per_night", "percent"].includes(basis)) return fail("Choose how it is charged.");
    const name = str(formData, "name");
    if (!name) return fail("Name the charge.");
    const raw = str(formData, "amount");
    // Percent charges are stored in basis points (12.5% → 1250); fixed amounts in minor units.
    const amount = basis === "percent" ? Math.round(Number(raw) * 100) : parseMoney(raw);
    if (!amount || amount <= 0 || (basis === "percent" && amount > 5000)) return fail("Enter a valid amount.");
    const [property] = await db.select({ id: properties.id }).from(properties).limit(1);
    const [row] = await db.insert(charges).values({ propertyId: property.id, kind, basis, name, amount }).returning({ id: charges.id });
    await audit(user, "pricing.charge_add", "charge", row.id, { kind, basis, name, amount });
    return ok("Charge saved.");
  } catch (error) {
    return failFrom(error);
  }
}

export async function toggleCharge(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  const id = str(formData, "id");
  const [row] = await db.select({ active: charges.active }).from(charges).where(eq(charges.id, id));
  if (!row) return fail("Charge not found.");
  await db.update(charges).set({ active: !row.active }).where(eq(charges.id, id));
  await audit(user, "pricing.charge_toggle", "charge", id, { active: !row.active });
  return ok(row.active ? "Charge paused." : "Charge active.");
}

export async function addPromotion(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  try {
    const code = str(formData, "code").toUpperCase();
    if (!/^[A-Z0-9-]{3,30}$/.test(code)) return fail("Codes use 3–30 letters, numbers or dashes.");
    const percentOff = Number(str(formData, "percentOff")) || null;
    const amountOff = parseMoney(formData.get("amountOff"));
    if (!percentOff === !amountOff) return fail("Give either a percentage or a fixed amount.");
    if (percentOff && (percentOff < 1 || percentOff > 90)) return fail("Percentage must be 1–90.");
    const [row] = await db
      .insert(promotions)
      .values({
        code,
        description: str(formData, "description") || code,
        percentOff,
        amountOff,
        startsOn: optional(formData, "startsOn"),
        endsOn: optional(formData, "endsOn"),
        minNights: Number(str(formData, "minNights")) || null,
        maxRedemptions: Number(str(formData, "maxRedemptions")) || null,
      })
      .returning({ id: promotions.id });
    await audit(user, "pricing.promotion_add", "promotion", row.id, { code });
    return ok(`Promotion ${code} created.`);
  } catch (error) {
    if (isUniqueViolation(error)) return fail("That code already exists.");
    return failFrom(error);
  }
}

export async function togglePromotion(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const user = await requirePermission("pricing.manage");
  const id = str(formData, "id");
  const [row] = await db.select({ active: promotions.active }).from(promotions).where(eq(promotions.id, id));
  if (!row) return fail("Promotion not found.");
  await db.update(promotions).set({ active: !row.active }).where(eq(promotions.id, id));
  await audit(user, "pricing.promotion_toggle", "promotion", id, { active: !row.active });
  return ok(row.active ? "Promotion paused." : "Promotion active.");
}

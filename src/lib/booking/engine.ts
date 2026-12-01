import { createHash, randomBytes, randomInt } from "node:crypto";
import { and, asc, eq, gt, gte, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { Database, DbOrTx, Tx } from "@/db";
import {
  accommodationOptions,
  accommodationUnits,
  auditLogs,
  availabilityBlocks,
  charges,
  guests,
  inventoryNights,
  optionUnits,
  pricingRules,
  promotions,
  properties,
  reservationGuests,
  reservationItems,
  reservations,
} from "@/db/schema";
import { addDays, eachNight, propertyToday } from "./dates";
import { BookingError } from "./errors";
import { quoteStay, type Quote } from "./pricing";
import { assertStayAllowed, roomsForParty } from "./rules";

export type ReservationStatus = (typeof reservations.status.enumValues)[number];

/** Statuses that hold inventory. */
export const ACTIVE_STATUSES: ReservationStatus[] = ["pending", "awaiting_payment", "confirmed", "checked_in"];
const HOLD_STATUSES: ReservationStatus[] = ["pending", "awaiting_payment"];

const TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  pending: ["awaiting_payment", "confirmed", "cancelled", "expired"],
  awaiting_payment: ["pending", "confirmed", "cancelled", "expired"],
  confirmed: ["checked_in", "cancelled"],
  checked_in: ["checked_out"],
  checked_out: [],
  cancelled: ["refunded"],
  expired: [],
  refunded: [],
};

export function canTransition(from: ReservationStatus, to: ReservationStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/* ───────────────────────── Context loading ───────────────────────── */

export interface OptionContext {
  option: typeof accommodationOptions.$inferSelect;
  property: typeof properties.$inferSelect;
  unitIds: string[];
}

export async function loadOptionContext(tx: DbOrTx, slugOrId: { slug: string } | { id: string }): Promise<OptionContext> {
  const where =
    "slug" in slugOrId ? eq(accommodationOptions.slug, slugOrId.slug) : eq(accommodationOptions.id, slugOrId.id);
  const [row] = await tx
    .select({ option: accommodationOptions, property: properties })
    .from(accommodationOptions)
    .innerJoin(properties, eq(properties.id, accommodationOptions.propertyId))
    .where(and(where, eq(accommodationOptions.active, true)))
    .limit(1);
  if (!row) throw new BookingError("OPTION_NOT_FOUND", "This accommodation option is not available.");

  const units = await tx
    .select({ id: accommodationUnits.id })
    .from(optionUnits)
    .innerJoin(accommodationUnits, eq(accommodationUnits.id, optionUnits.unitId))
    .where(
      and(
        eq(optionUnits.optionId, row.option.id),
        eq(accommodationUnits.active, true),
        eq(accommodationUnits.bookable, true),
      ),
    )
    .orderBy(asc(accommodationUnits.sortOrder));
  if (units.length === 0) throw new BookingError("OPTION_NOT_FOUND", "This accommodation option has no bookable rooms.");
  return { ...row, unitIds: units.map((u) => u.id) };
}

/* ───────────────────────── Holds ───────────────────────── */

/** Expires reservation holds past their deadline and releases their nights. Idempotent. */
export async function expireStaleHolds(tx: DbOrTx, now: Date = new Date()): Promise<string[]> {
  const expired = await tx
    .update(reservations)
    .set({ status: "expired", updatedAt: now })
    .where(and(inArray(reservations.status, HOLD_STATUSES), lt(reservations.holdExpiresAt, now)))
    .returning({ id: reservations.id });
  const ids = expired.map((r) => r.id);
  if (ids.length > 0) await tx.delete(inventoryNights).where(inArray(inventoryNights.reservationId, ids));
  return ids;
}

/* ───────────────────────── Availability ───────────────────────── */

export interface Conflicts {
  reservedNights: string[];
  blockedNights: string[];
}

async function findConflicts(
  tx: DbOrTx,
  ctx: OptionContext,
  checkIn: string,
  checkOut: string,
  excludeReservationId?: string,
): Promise<Conflicts> {
  const lastNight = addDays(checkOut, -1);
  const claimed = await tx
    .selectDistinct({ night: inventoryNights.night })
    .from(inventoryNights)
    .where(
      and(
        inArray(inventoryNights.unitId, ctx.unitIds),
        gte(inventoryNights.night, checkIn),
        lte(inventoryNights.night, lastNight),
        excludeReservationId ? sql`${inventoryNights.reservationId} <> ${excludeReservationId}` : undefined,
      ),
    );
  const blocks = await tx
    .select({ start: availabilityBlocks.startDate, end: availabilityBlocks.endDate })
    .from(availabilityBlocks)
    .where(
      and(
        eq(availabilityBlocks.propertyId, ctx.property.id),
        or(isNull(availabilityBlocks.unitId), inArray(availabilityBlocks.unitId, ctx.unitIds)),
        lt(availabilityBlocks.startDate, checkOut),
        gt(availabilityBlocks.endDate, checkIn),
      ),
    );
  const stay = new Set(eachNight(checkIn, checkOut));
  const blockedNights = [
    ...new Set(blocks.flatMap((b) => eachNight(b.start, b.end)).filter((night) => stay.has(night))),
  ].sort();
  return { reservedNights: claimed.map((c) => c.night).sort(), blockedNights };
}

function assertNoConflicts(conflicts: Conflicts): void {
  if (conflicts.reservedNights.length > 0 || conflicts.blockedNights.length > 0) {
    throw new BookingError("UNAVAILABLE", "Those dates are no longer available. Please choose different dates.");
  }
}

/** Nights in [from, to) that cannot be booked for an option — for calendars. */
export async function unavailableNights(database: Database, slug: string, from: string, to: string): Promise<string[]> {
  await expireStaleHolds(database);
  const ctx = await loadOptionContext(database, { slug });
  const conflicts = await findConflicts(database, ctx, from, to);
  return [...new Set([...conflicts.reservedNights, ...conflicts.blockedNights])].sort();
}

/* ───────────────────────── Quotes ───────────────────────── */

export interface StayInput {
  optionSlug: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  promoCode?: string | null;
}

async function loadPromotion(tx: DbOrTx, code: string | null | undefined) {
  if (!code?.trim()) return null;
  const [promo] = await tx
    .select()
    .from(promotions)
    .where(sql`upper(${promotions.code}) = ${code.trim().toUpperCase()}`)
    .limit(1);
  if (!promo) throw new BookingError("PROMOTION_INVALID", "That promotion code was not recognised.");
  return promo;
}

async function priceStay(tx: DbOrTx, ctx: OptionContext, input: StayInput, today: string): Promise<{ quote: Quote; promotionId: string | null }> {
  const [rules, propertyCharges, promotion] = await Promise.all([
    tx.select().from(pricingRules).where(eq(pricingRules.optionId, ctx.option.id)),
    tx
      .select()
      .from(charges)
      .where(
        and(
          eq(charges.propertyId, ctx.property.id),
          or(isNull(charges.optionId), eq(charges.optionId, ctx.option.id)),
        ),
      )
      .orderBy(asc(charges.sortOrder)),
    loadPromotion(tx, input.promoCode),
  ]);
  const quote = quoteStay({
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    guests: input.adults + input.children,
    baseGuests: ctx.option.baseGuests,
    currency: ctx.property.currency,
    depositPercent: ctx.property.depositPercent,
    rules,
    charges: propertyCharges,
    promotion,
    today,
  });
  return { quote, promotionId: promotion?.id ?? null };
}

function validateStay(ctx: OptionContext, input: StayInput, today: string): number {
  return assertStayAllowed(
    input,
    {
      minNights: ctx.option.minNights,
      maxNights: ctx.option.maxNights,
      maxGuests: ctx.option.maxGuests,
      closedToArrival: ctx.option.closedToArrival,
      closedToDeparture: ctx.option.closedToDeparture,
      minLeadDays: ctx.property.minLeadDays,
      maxAdvanceDays: ctx.property.maxAdvanceDays,
    },
    today,
  );
}

export interface AvailabilityResult {
  available: boolean;
  nights: number;
  rooms: number;
  quote: Quote;
  message?: string;
}

/** Read-only availability + price check. Advisory only — the write path re-checks under lock. */
export async function checkStay(database: Database, input: StayInput, now: Date = new Date()): Promise<AvailabilityResult> {
  await expireStaleHolds(database, now);
  const ctx = await loadOptionContext(database, { slug: input.optionSlug });
  const today = propertyToday(now);
  const nights = validateStay(ctx, input, today);
  const rooms = roomsForParty(input.adults + input.children, ctx.option.guestsPerRoom, ctx.unitIds.length);
  const conflicts = await findConflicts(database, ctx, input.checkIn, input.checkOut);
  const { quote } = await priceStay(database, ctx, input, today);
  const available = conflicts.reservedNights.length === 0 && conflicts.blockedNights.length === 0;
  return {
    available,
    nights,
    rooms,
    quote,
    message: available ? undefined : "Those dates are not available. Please try different dates.",
  };
}

/* ───────────────────────── Creation ───────────────────────── */

export interface GuestDetails {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country?: string | null;
  marketingConsent?: boolean;
}

export interface CreateReservationInput extends StayInput {
  guest: GuestDetails;
  specialRequests?: string | null;
  arrivalTime?: string | null;
  policyVersion: string;
  /** Whether online payment is live. If false, every booking becomes a reservation request. */
  paymentsEnabled: boolean;
  source?: "direct" | "phone" | "walk_in" | "manual";
  /** Admin-created bookings may be confirmed immediately. */
  confirmImmediately?: boolean;
  actorUserId?: string | null;
}

export interface CreatedReservation {
  id: string;
  reference: string;
  status: ReservationStatus;
  accessToken: string;
  totalAmount: number | null;
  depositDue: number | null;
  currency: string;
  holdExpiresAt: Date | null;
}

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateReference(): string {
  let ref = "JJ-";
  for (let i = 0; i < 6; i++) ref += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return ref;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isUniqueViolation(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; current && depth < 4; depth++) {
    if (typeof current === "object" && "code" in current && (current as { code: unknown }).code === "23505") return true;
    current = (current as { cause?: unknown }).cause;
  }
  return false;
}

export async function lockProperty(tx: Tx, propertyId: string): Promise<void> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${propertyId}))`);
}

async function upsertGuest(tx: Tx, details: GuestDetails, now: Date): Promise<string> {
  const email = details.email.trim().toLowerCase();
  const [existing] = await tx
    .select({ id: guests.id })
    .from(guests)
    .where(sql`lower(${guests.email}) = ${email}`)
    .limit(1);
  const fields = {
    firstName: details.firstName.trim(),
    lastName: details.lastName.trim(),
    phone: details.phone.trim(),
    country: details.country?.trim() || null,
    updatedAt: now,
  };
  if (existing) {
    await tx
      .update(guests)
      .set({ ...fields, ...(details.marketingConsent ? { marketingConsent: true } : {}) })
      .where(eq(guests.id, existing.id));
    return existing.id;
  }
  const [created] = await tx
    .insert(guests)
    .values({ ...fields, email, marketingConsent: Boolean(details.marketingConsent) })
    .returning({ id: guests.id });
  return created.id;
}

/** Claims every (unit, night) row; a concurrent claim surfaces as a unique violation. */
async function claimNights(tx: Tx, reservationId: string, unitIds: string[], checkIn: string, checkOut: string): Promise<void> {
  const rows = unitIds.flatMap((unitId) => eachNight(checkIn, checkOut).map((night) => ({ unitId, night, reservationId })));
  try {
    await tx.insert(inventoryNights).values(rows);
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new BookingError("UNAVAILABLE", "Those dates were just reserved by another guest. Please choose different dates.");
    }
    throw error;
  }
}

export async function createReservation(
  database: Database,
  input: CreateReservationInput,
  now: Date = new Date(),
): Promise<CreatedReservation> {
  const accessToken = randomBytes(32).toString("base64url");
  return database.transaction(async (tx) => {
    const ctx = await loadOptionContext(tx, { slug: input.optionSlug });
    await lockProperty(tx, ctx.property.id);
    await expireStaleHolds(tx, now);

    const today = propertyToday(now);
    const nights = validateStay(ctx, input, today);
    assertNoConflicts(await findConflicts(tx, ctx, input.checkIn, input.checkOut));
    const { quote, promotionId } = await priceStay(tx, ctx, input, today);

    const guestCount = input.adults + input.children;
    const rooms = roomsForParty(guestCount, ctx.option.guestsPerRoom, ctx.unitIds.length);
    const allocated = ctx.unitIds.slice(0, rooms);
    const lockedUnits = ctx.option.exclusiveUse ? ctx.unitIds : allocated;

    const payOnline = input.paymentsEnabled && quote.priced && ctx.property.paymentMode !== "request";
    const status: ReservationStatus = input.confirmImmediately ? "confirmed" : payOnline ? "awaiting_payment" : "pending";
    const holdExpiresAt =
      status === "confirmed"
        ? null
        : new Date(
            now.getTime() +
              (payOnline ? ctx.property.paymentHoldMinutes * 60_000 : ctx.property.requestHoldHours * 3_600_000),
          );

    const guestId = await upsertGuest(tx, input.guest, now);
    const snapshot = quote.priced ? quote.snapshot : null;
    const [created] = await tx
      .insert(reservations)
      .values({
        reference: generateReference(),
        optionId: ctx.option.id,
        guestId,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights,
        adults: input.adults,
        children: input.children,
        roomsAllocated: rooms,
        status,
        source: input.source ?? "direct",
        currency: ctx.property.currency,
        totalAmount: snapshot?.total ?? null,
        depositDue: snapshot ? (ctx.property.paymentMode === "full" ? snapshot.total : snapshot.depositDue) : null,
        pricing: snapshot,
        promotionId,
        specialRequests: input.specialRequests?.trim() || null,
        arrivalTime: input.arrivalTime?.trim() || null,
        holdExpiresAt,
        policyVersion: input.policyVersion,
        policyAcceptedAt: now,
        accessTokenHash: hashToken(accessToken),
        confirmedAt: status === "confirmed" ? now : null,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    await tx.insert(reservationItems).values(allocated.map((unitId) => ({ reservationId: created.id, unitId })));
    await tx.insert(reservationGuests).values({
      reservationId: created.id,
      fullName: `${input.guest.firstName.trim()} ${input.guest.lastName.trim()}`,
      isPrimary: true,
    });
    await claimNights(tx, created.id, lockedUnits, input.checkIn, input.checkOut);
    if (status === "confirmed" && promotionId) await redeemPromotion(tx, promotionId);
    if (input.actorUserId) {
      await tx.insert(auditLogs).values({
        userId: input.actorUserId,
        action: "reservation.create",
        entity: "reservation",
        entityId: created.id,
        details: { reference: created.reference, status },
      });
    }

    return {
      id: created.id,
      reference: created.reference,
      status: created.status,
      accessToken,
      totalAmount: created.totalAmount,
      depositDue: created.depositDue,
      currency: created.currency,
      holdExpiresAt: created.holdExpiresAt,
    };
  });
}

async function redeemPromotion(tx: Tx, promotionId: string): Promise<void> {
  await tx
    .update(promotions)
    .set({ redemptions: sql`${promotions.redemptions} + 1` })
    .where(eq(promotions.id, promotionId));
}

/* ───────────────────────── Transitions ───────────────────────── */

export interface TransitionOptions {
  actorUserId?: string | null;
  reason?: string | null;
  now?: Date;
}

async function loadForUpdate(tx: Tx, reservationId: string) {
  const [row] = await tx
    .select()
    .from(reservations)
    .where(eq(reservations.id, reservationId))
    .for("update")
    .limit(1);
  if (!row) throw new BookingError("NOT_FOUND", "Reservation not found.");
  return row;
}

async function audit(tx: Tx, actorUserId: string | null | undefined, action: string, entityId: string, details: object) {
  await tx.insert(auditLogs).values({ userId: actorUserId ?? null, action, entity: "reservation", entityId, details });
}

/**
 * Moves a reservation to a new status, enforcing the transition table and releasing
 * inventory when it stops being active. Confirming a reservation whose hold already expired
 * re-claims its nights only if they are still free (late payment case).
 */
export async function transitionReservation(
  database: Database | Tx,
  reservationId: string,
  to: ReservationStatus,
  options: TransitionOptions = {},
): Promise<typeof reservations.$inferSelect> {
  const now = options.now ?? new Date();
  const run = async (tx: Tx) => {
    const current = await loadForUpdate(tx, reservationId);
    const ctx = await loadOptionContext(tx, { id: current.optionId });
    await lockProperty(tx, ctx.property.id);

    const lateConfirmation = current.status === "expired" && to === "confirmed";
    if (!lateConfirmation && !canTransition(current.status, to)) {
      throw new BookingError("INVALID_TRANSITION", `A ${current.status.replace("_", " ")} reservation cannot become ${to.replace("_", " ")}.`);
    }
    if (lateConfirmation) {
      assertNoConflicts(await findConflicts(tx, ctx, current.checkIn, current.checkOut, current.id));
      const locked = ctx.option.exclusiveUse
        ? ctx.unitIds
        : (await tx.select({ unitId: reservationItems.unitId }).from(reservationItems).where(eq(reservationItems.reservationId, current.id))).map((r) => r.unitId);
      await claimNights(tx, current.id, locked, current.checkIn, current.checkOut);
    }

    const releases = ACTIVE_STATUSES.includes(current.status) && !ACTIVE_STATUSES.includes(to) && to !== "checked_out";
    if (releases) await tx.delete(inventoryNights).where(eq(inventoryNights.reservationId, current.id));

    const [updated] = await tx
      .update(reservations)
      .set({
        status: to,
        updatedAt: now,
        ...(to === "confirmed" ? { confirmedAt: now, holdExpiresAt: null } : {}),
        ...(to === "cancelled" ? { cancelledAt: now, cancelReason: options.reason ?? null } : {}),
      })
      .where(eq(reservations.id, current.id))
      .returning();
    if (to === "confirmed" && current.promotionId) await redeemPromotion(tx, current.promotionId);
    await audit(tx, options.actorUserId, `reservation.${to}`, current.id, {
      from: current.status,
      to,
      reason: options.reason ?? undefined,
    });
    return updated;
  };
  // Drizzle transaction handles expose `rollback`; a plain database handle does not.
  return "rollback" in database ? run(database as Tx) : (database as Database).transaction(run);
}

/** Extends or converts a hold, e.g. moving a request into the payment flow. */
export async function setHold(tx: DbOrTx, reservationId: string, status: "pending" | "awaiting_payment", holdExpiresAt: Date): Promise<void> {
  await tx
    .update(reservations)
    .set({ status, holdExpiresAt, updatedAt: new Date() })
    .where(and(eq(reservations.id, reservationId), inArray(reservations.status, HOLD_STATUSES)));
}

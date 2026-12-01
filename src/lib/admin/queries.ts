import "server-only";
import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, lt, lte, or, sql, sum } from "drizzle-orm";
import { db } from "@/db";
import {
  accommodationOptions,
  auditLogs,
  availabilityBlocks,
  contactEnquiries,
  guests,
  inventoryNights,
  payments,
  refunds,
  reservations,
  users,
} from "@/db/schema";
import { addDays, propertyToday } from "@/lib/booking/dates";
import type { ReservationStatus } from "@/lib/booking/engine";

export const ALL_STATUSES: ReservationStatus[] = ["pending", "awaiting_payment", "confirmed", "checked_in", "checked_out", "cancelled", "expired", "refunded"];
const UPCOMING: ReservationStatus[] = ["pending", "awaiting_payment", "confirmed"];

export async function dashboardStats() {
  const today = propertyToday();
  const monthStart = `${today.slice(0, 7)}-01`;
  const horizon = 30;

  const [byStatus, upcoming, inHouse, revenueAll, revenueMonth, refunded, occupied, attention, newEnquiries, activity] = await Promise.all([
    db.select({ status: reservations.status, n: count() }).from(reservations).groupBy(reservations.status),
    db
      .select({ id: reservations.id, reference: reservations.reference, checkIn: reservations.checkIn, checkOut: reservations.checkOut, status: reservations.status, guests: sql<number>`${reservations.adults} + ${reservations.children}`, firstName: guests.firstName, lastName: guests.lastName })
      .from(reservations)
      .innerJoin(guests, eq(guests.id, reservations.guestId))
      .where(and(inArray(reservations.status, UPCOMING), gte(reservations.checkIn, today), lte(reservations.checkIn, addDays(today, 14))))
      .orderBy(asc(reservations.checkIn))
      .limit(8),
    db
      .select({ id: reservations.id, reference: reservations.reference, checkOut: reservations.checkOut, firstName: guests.firstName, lastName: guests.lastName, status: reservations.status })
      .from(reservations)
      .innerJoin(guests, eq(guests.id, reservations.guestId))
      .where(or(eq(reservations.status, "checked_in"), and(eq(reservations.status, "confirmed"), lte(reservations.checkIn, today), sql`${reservations.checkOut} > ${today}`))),
    db.select({ total: sum(payments.amount) }).from(payments).where(eq(payments.status, "success")),
    db.select({ total: sum(payments.amount) }).from(payments).where(and(eq(payments.status, "success"), gte(payments.paidAt, new Date(`${monthStart}T00:00:00Z`)))),
    db.select({ total: sum(refunds.amount) }).from(refunds).where(eq(refunds.status, "processed")),
    db
      .select({ nights: sql<number>`count(distinct ${inventoryNights.night})` })
      .from(inventoryNights)
      .innerJoin(reservations, eq(reservations.id, inventoryNights.reservationId))
      .where(and(gte(inventoryNights.night, today), lt(inventoryNights.night, addDays(today, horizon)), inArray(reservations.status, ["confirmed", "checked_in"]))),
    db
      .select({ id: reservations.id, reference: reservations.reference, status: reservations.status, needsAttention: reservations.needsAttention, checkIn: reservations.checkIn })
      .from(reservations)
      .where(or(isNotNull(reservations.needsAttention), eq(reservations.status, "pending")))
      .orderBy(asc(reservations.checkIn))
      .limit(10),
    db.select({ n: count() }).from(contactEnquiries).where(eq(contactEnquiries.status, "new")),
    db
      .select({ id: auditLogs.id, action: auditLogs.action, entity: auditLogs.entity, entityId: auditLogs.entityId, createdAt: auditLogs.createdAt, userName: users.name })
      .from(auditLogs)
      .leftJoin(users, eq(users.id, auditLogs.userId))
      .orderBy(desc(auditLogs.createdAt))
      .limit(10),
  ]);

  const statusCounts = Object.fromEntries(ALL_STATUSES.map((s) => [s, byStatus.find((b) => b.status === s)?.n ?? 0])) as Record<ReservationStatus, number>;
  return {
    statusCounts,
    total: byStatus.reduce((a, b) => a + b.n, 0),
    upcoming,
    inHouse,
    revenue: Number(revenueAll[0]?.total ?? 0) - Number(refunded[0]?.total ?? 0),
    revenueMonth: Number(revenueMonth[0]?.total ?? 0),
    occupancy: Math.round((Number(occupied[0]?.nights ?? 0) / horizon) * 100),
    attention,
    newEnquiries: newEnquiries[0]?.n ?? 0,
    activity,
  };
}

export interface ReservationFilters {
  q?: string;
  status?: string;
  from?: string;
  to?: string;
  page?: number;
}

export const PAGE_SIZE = 25;

export async function listReservations(filters: ReservationFilters) {
  const conditions = [];
  if (filters.status && ALL_STATUSES.includes(filters.status as ReservationStatus)) conditions.push(eq(reservations.status, filters.status as ReservationStatus));
  if (filters.from) conditions.push(gte(reservations.checkOut, filters.from));
  if (filters.to) conditions.push(lte(reservations.checkIn, filters.to));
  if (filters.q) {
    const term = `%${filters.q.replace(/[%_]/g, "")}%`;
    conditions.push(or(ilike(reservations.reference, term), ilike(guests.email, term), ilike(guests.firstName, term), ilike(guests.lastName, term), ilike(guests.phone, term)));
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const page = Math.max(1, filters.page ?? 1);
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ r: reservations, g: guests, optionName: accommodationOptions.name })
      .from(reservations)
      .innerJoin(guests, eq(guests.id, reservations.guestId))
      .innerJoin(accommodationOptions, eq(accommodationOptions.id, reservations.optionId))
      .where(where)
      .orderBy(desc(reservations.checkIn))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(reservations).innerJoin(guests, eq(guests.id, reservations.guestId)).where(where),
  ]);
  return { rows, total: n, page, pages: Math.max(1, Math.ceil(n / PAGE_SIZE)) };
}

export async function calendarMonth(from: string, to: string) {
  const [bookings, blocks] = await Promise.all([
    db
      .select({ id: reservations.id, reference: reservations.reference, checkIn: reservations.checkIn, checkOut: reservations.checkOut, status: reservations.status, firstName: guests.firstName, lastName: guests.lastName, source: reservations.source })
      .from(reservations)
      .innerJoin(guests, eq(guests.id, reservations.guestId))
      .where(and(inArray(reservations.status, ["pending", "awaiting_payment", "confirmed", "checked_in", "checked_out"]), lt(reservations.checkIn, to), sql`${reservations.checkOut} > ${from}`))
      .orderBy(asc(reservations.checkIn)),
    db
      .select()
      .from(availabilityBlocks)
      .where(and(lt(availabilityBlocks.startDate, to), sql`${availabilityBlocks.endDate} > ${from}`))
      .orderBy(asc(availabilityBlocks.startDate)),
  ]);
  return { bookings, blocks };
}

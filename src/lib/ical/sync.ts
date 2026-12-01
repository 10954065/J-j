import "server-only";
import { isIP } from "node:net";
import { and, eq, gt, inArray, isNull, lt, or, sql } from "drizzle-orm";
import type { Database } from "@/db";
import { availabilityBlocks, calendarIntegrations, calendarSyncLogs, reservations } from "@/db/schema";
import { ACTIVE_STATUSES } from "@/lib/booking/engine";
import { parseCalendar } from "./parse";

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 20_000;

export type Fetcher = (url: string) => Promise<string>;

/** Only public HTTPS hosts — never internal addresses (SSRF protection). */
export function isAllowedFeedUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password) return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || isIP(host.replace(/^\[|\]$/g, ""))) return false;
    return true;
  } catch {
    return false;
  }
}

export const httpFetcher: Fetcher = async (url) => {
  if (!isAllowedFeedUrl(url)) throw new Error("Calendar URL must be a public https:// address");
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "follow", cache: "no-store", headers: { accept: "text/calendar" } });
  if (!isAllowedFeedUrl(response.url || url)) throw new Error("Calendar feed redirected to a disallowed address");
  if (!response.ok) throw new Error(`Calendar feed returned HTTP ${response.status}`);
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) throw new Error("Calendar feed is too large");
  const text = await response.text();
  if (text.length > MAX_BYTES) throw new Error("Calendar feed is too large");
  return text;
};

export interface SyncResult {
  status: "success" | "failed";
  eventsFound: number;
  created: number;
  updated: number;
  removed: number;
  conflicts: number;
  error?: string;
}

/**
 * Imports one external calendar. External bookings become `external` availability blocks
 * (so they can never be double-booked directly). Overlaps with existing direct reservations
 * are flagged for a human — never silently resolved.
 */
export async function syncIntegration(database: Database, integrationId: string, trigger: string, fetcher: Fetcher = httpFetcher, now = new Date()): Promise<SyncResult> {
  const [integration] = await database.select().from(calendarIntegrations).where(eq(calendarIntegrations.id, integrationId));
  if (!integration) throw new Error("Integration not found");
  const [log] = await database.insert(calendarSyncLogs).values({ integrationId, trigger, status: "running" }).returning({ id: calendarSyncLogs.id });

  const finish = async (result: SyncResult) => {
    await database
      .update(calendarSyncLogs)
      .set({ status: result.status, eventsFound: result.eventsFound, created: result.created, updated: result.updated, removed: result.removed, conflicts: result.conflicts, error: result.error ?? null, finishedAt: new Date() })
      .where(eq(calendarSyncLogs.id, log.id));
    await database
      .update(calendarIntegrations)
      .set({ lastSyncedAt: new Date(), lastStatus: result.status, lastError: result.error ?? null })
      .where(eq(calendarIntegrations.id, integrationId));
    return result;
  };

  if (!integration.importUrl) return finish({ status: "failed", eventsFound: 0, created: 0, updated: 0, removed: 0, conflicts: 0, error: "No import URL configured" });

  let events;
  try {
    events = parseCalendar(await fetcher(integration.importUrl));
  } catch (error) {
    return finish({ status: "failed", eventsFound: 0, created: 0, updated: 0, removed: 0, conflicts: 0, error: error instanceof Error ? error.message : "Fetch failed" });
  }

  const today = now.toISOString().slice(0, 10);
  const relevant = events.filter((e) => e.end > today);
  const result = await database.transaction(async (tx) => {
    let created = 0;
    let updated = 0;
    let conflicts = 0;
    const existing = await tx.select().from(availabilityBlocks).where(eq(availabilityBlocks.integrationId, integrationId));
    const byUid = new Map(existing.map((b) => [b.externalUid, b]));

    for (const event of relevant) {
      const clash = await tx
        .select({ id: reservations.id, reference: reservations.reference })
        .from(reservations)
        .where(and(inArray(reservations.status, ACTIVE_STATUSES), lt(reservations.checkIn, event.end), gt(reservations.checkOut, event.start)))
        .limit(1);
      const conflictId = clash[0]?.id ?? null;
      if (conflictId) {
        conflicts++;
        await tx
          .update(reservations)
          .set({ needsAttention: `Overlaps an external (${integration.provider}) booking ${event.start} → ${event.end}. Check both calendars and resolve manually.` })
          .where(and(eq(reservations.id, conflictId), or(isNull(reservations.needsAttention), sql`${reservations.needsAttention} not like 'Overlaps an external%'`)));
      }
      const reason = `${integration.name}${event.summary ? ` · ${event.summary}` : ""}`.slice(0, 200);
      const prior = byUid.get(event.uid);
      if (!prior) {
        await tx.insert(availabilityBlocks).values({
          propertyId: integration.propertyId,
          startDate: event.start,
          endDate: event.end,
          type: "external",
          reason,
          integrationId,
          externalUid: event.uid,
          conflictReservationId: conflictId,
        });
        created++;
      } else if (prior.startDate !== event.start || prior.endDate !== event.end || prior.conflictReservationId !== conflictId) {
        await tx.update(availabilityBlocks).set({ startDate: event.start, endDate: event.end, reason, conflictReservationId: conflictId }).where(eq(availabilityBlocks.id, prior.id));
        updated++;
      }
      byUid.delete(event.uid);
    }

    // Anything no longer in the feed was cancelled externally (past blocks are kept as history).
    const stale = [...byUid.values()].filter((b) => b.endDate > today).map((b) => b.id);
    if (stale.length) await tx.delete(availabilityBlocks).where(inArray(availabilityBlocks.id, stale));
    return { created, updated, removed: stale.length, conflicts };
  });

  return finish({ status: "success", eventsFound: relevant.length, ...result });
}

/** Integrations whose interval has elapsed. */
export async function dueIntegrations(database: Database, now = new Date()): Promise<string[]> {
  const rows = await database
    .select({ id: calendarIntegrations.id, last: calendarIntegrations.lastSyncedAt, interval: calendarIntegrations.syncIntervalMinutes })
    .from(calendarIntegrations)
    .where(and(eq(calendarIntegrations.active, true), sql`${calendarIntegrations.importUrl} is not null`));
  return rows.filter((r) => !r.last || now.getTime() - r.last.getTime() >= r.interval * 60_000 - 30_000).map((r) => r.id);
}

/** Blocks exported to other channels: active direct reservations and manual blocks (never re-export imports). */
export async function exportableBlocks(database: Database, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  const [res, blocks] = await Promise.all([
    database
      .select({ id: reservations.id, reference: reservations.reference, checkIn: reservations.checkIn, checkOut: reservations.checkOut, updatedAt: reservations.updatedAt })
      .from(reservations)
      .where(and(inArray(reservations.status, ACTIVE_STATUSES), gt(reservations.checkOut, today))),
    database
      .select()
      .from(availabilityBlocks)
      .where(and(inArray(availabilityBlocks.type, ["manual", "maintenance"]), gt(availabilityBlocks.endDate, today))),
  ]);
  return [
    ...res.map((r) => ({ uid: `${r.reference}@jayjordans`, start: r.checkIn, end: r.checkOut, summary: "Reserved (direct booking)", stamp: r.updatedAt })),
    ...blocks.map((b) => ({ uid: `block-${b.id}@jayjordans`, start: b.startDate, end: b.endDate, summary: "Not available", stamp: b.createdAt })),
  ];
}


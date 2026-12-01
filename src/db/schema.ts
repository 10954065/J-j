import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ───────────────────────── Enums ───────────────────────── */

export const userRole = pgEnum("user_role", [
  "super_admin",
  "property_manager",
  "reservation_manager",
  "content_manager",
]);

export const reservationStatus = pgEnum("reservation_status", [
  "pending", // reservation request awaiting host confirmation (holds inventory)
  "awaiting_payment", // payment initiated, short hold (holds inventory)
  "confirmed",
  "checked_in",
  "checked_out",
  "cancelled",
  "expired",
  "refunded",
]);

export const reservationSource = pgEnum("reservation_source", ["direct", "phone", "walk_in", "manual"]);

export const blockType = pgEnum("block_type", ["manual", "maintenance", "external"]);

export const pricingRuleKind = pgEnum("pricing_rule_kind", ["base", "weekend", "seasonal", "length_of_stay"]);

export const chargeKind = pgEnum("charge_kind", ["fee", "tax"]);
export const chargeBasis = pgEnum("charge_basis", ["per_stay", "per_night", "per_guest_per_night", "percent"]);

export const paymentMode = pgEnum("payment_mode", ["request", "deposit", "full"]);
export const paymentKind = pgEnum("payment_kind", ["deposit", "full", "balance", "offline"]);
export const paymentStatus = pgEnum("payment_status", [
  "initialized",
  "success",
  "failed",
  "abandoned",
  "refunded",
  "partially_refunded",
]);
export const refundStatus = pgEnum("refund_status", ["pending", "processed", "failed"]);

export const syncStatus = pgEnum("sync_status", ["success", "failed", "running"]);
export const notificationStatus = pgEnum("notification_status", ["sent", "failed", "skipped"]);
export const enquiryStatus = pgEnum("enquiry_status", ["new", "responded", "archived"]);
export const mediaKind = pgEnum("media_kind", ["image", "video"]);

/* ───────────────────────── Identity & access ───────────────────────── */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    active: boolean("active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("users_email_unique").on(sql`lower(${t.email})`)],
);

export const sessions = pgTable(
  "sessions",
  {
    /** SHA-256 of the opaque session token; the raw token only lives in the cookie. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    userAgent: text("user_agent"),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ───────────────────────── Property & inventory ───────────────────────── */

export const properties = pgTable("properties", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  legalName: text("legal_name"),
  addressLine: text("address_line"),
  locality: text("locality").notNull(),
  region: text("region").notNull(),
  country: text("country").notNull(),
  /** Free-text query used for the embedded map until verified coordinates are supplied. */
  mapQuery: text("map_query").notNull(),
  latitude: text("latitude"),
  longitude: text("longitude"),
  directions: text("directions"),
  timezone: text("timezone").notNull().default("Africa/Accra"),
  currency: text("currency").notNull().default("GHS"),
  checkInTime: text("check_in_time").notNull(),
  checkOutTime: text("check_out_time").notNull(),
  phone: text("phone"),
  whatsapp: text("whatsapp"),
  email: text("email"),
  instagramUrl: text("instagram_url"),
  airbnbUrl: text("airbnb_url"),
  paymentMode: paymentMode("payment_mode").notNull().default("request"),
  depositPercent: smallint("deposit_percent").notNull().default(50),
  /** Minutes a payment hold keeps dates reserved before expiring. */
  paymentHoldMinutes: smallint("payment_hold_minutes").notNull().default(30),
  /** Hours a reservation request keeps dates reserved awaiting host confirmation. */
  requestHoldHours: smallint("request_hold_hours").notNull().default(24),
  /** Earliest bookable day offset (0 = same-day arrivals allowed). */
  minLeadDays: smallint("min_lead_days").notNull().default(0),
  /** How far ahead guests may book. */
  maxAdvanceDays: smallint("max_advance_days").notNull().default(365),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** A physical, lockable space — e.g. a bedroom. */
export const accommodationUnits = pgTable(
  "accommodation_units",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    floor: text("floor"),
    bedSummary: text("bed_summary").notNull(),
    bathroomSummary: text("bathroom_summary"),
    sleeps: smallint("sleeps").notNull().default(2),
    description: text("description"),
    sortOrder: smallint("sort_order").notNull().default(0),
    active: boolean("active").notNull().default(true),
    /** False for units unavailable to short stays (e.g. long-term occupied floor). */
    bookable: boolean("bookable").notNull().default(true),
  },
  (t) => [uniqueIndex("units_property_code_unique").on(t.propertyId, t.code)],
);

/** A sellable configuration — what a guest actually books. */
export const accommodationOptions = pgTable("accommodation_options", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  headline: text("headline"),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  /** Guests included in the base nightly rate. */
  baseGuests: smallint("base_guests").notNull().default(2),
  maxGuests: smallint("max_guests").notNull(),
  /** Used to calculate how many rooms are opened for a party. */
  guestsPerRoom: smallint("guests_per_room").notNull().default(2),
  minNights: smallint("min_nights").notNull().default(1),
  maxNights: smallint("max_nights").notNull().default(30),
  /** When true, a booking takes every unit in the option (one party at a time). */
  exclusiveUse: boolean("exclusive_use").notNull().default(true),
  /** ISO weekday numbers (1=Mon … 7=Sun) on which arrival is not permitted. */
  closedToArrival: jsonb("closed_to_arrival").$type<number[]>().notNull().default([]),
  closedToDeparture: jsonb("closed_to_departure").$type<number[]>().notNull().default([]),
  active: boolean("active").notNull().default(true),
  sortOrder: smallint("sort_order").notNull().default(0),
  coverMediaId: uuid("cover_media_id"),
});

export const optionUnits = pgTable(
  "option_units",
  {
    optionId: uuid("option_id")
      .notNull()
      .references(() => accommodationOptions.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => accommodationUnits.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.optionId, t.unitId] })],
);

export const amenities = pgTable("amenities", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  name: text("name").notNull(),
  detail: text("detail"),
  featured: boolean("featured").notNull().default(false),
  sortOrder: smallint("sort_order").notNull().default(0),
});

/* ───────────────────────── Media ───────────────────────── */

export const galleryCategories = pgTable("gallery_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
});

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: mediaKind("kind").notNull().default("image"),
    url: text("url").notNull(),
    mobileUrl: text("mobile_url"),
    posterUrl: text("poster_url"),
    width: integer("width"),
    height: integer("height"),
    alt: text("alt").notNull(),
    caption: text("caption"),
    categoryId: uuid("category_id").references(() => galleryCategories.id, { onDelete: "set null" }),
    /** Where the file came from and its rights status — shown to admins only. */
    sourceNote: text("source_note"),
    inGallery: boolean("in_gallery").notNull().default(true),
    featured: boolean("featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("media_category_idx").on(t.categoryId, t.sortOrder)],
);

export const optionMedia = pgTable(
  "option_media",
  {
    optionId: uuid("option_id")
      .notNull()
      .references(() => accommodationOptions.id, { onDelete: "cascade" }),
    mediaId: uuid("media_id")
      .notNull()
      .references(() => mediaAssets.id, { onDelete: "cascade" }),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.optionId, t.mediaId] })],
);

/* ───────────────────────── Guests & reservations ───────────────────────── */

export const guests = pgTable(
  "guests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    phone: text("phone"),
    country: text("country"),
    notes: text("notes"),
    marketingConsent: boolean("marketing_consent").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("guests_email_unique").on(sql`lower(${t.email})`)],
);

export interface PricingSnapshot {
  currency: string;
  nights: { date: string; rate: number; rule: string }[];
  accommodation: number;
  fees: { name: string; amount: number }[];
  discounts: { name: string; amount: number }[];
  taxes: { name: string; amount: number }[];
  total: number;
  depositDue: number;
}

export const reservations = pgTable(
  "reservations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reference: text("reference").notNull().unique(),
    optionId: uuid("option_id")
      .notNull()
      .references(() => accommodationOptions.id, { onDelete: "restrict" }),
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "restrict" }),
    checkIn: date("check_in", { mode: "string" }).notNull(),
    checkOut: date("check_out", { mode: "string" }).notNull(),
    nights: smallint("nights").notNull(),
    adults: smallint("adults").notNull(),
    children: smallint("children").notNull().default(0),
    roomsAllocated: smallint("rooms_allocated").notNull(),
    status: reservationStatus("status").notNull(),
    source: reservationSource("source").notNull().default("direct"),
    currency: text("currency").notNull(),
    /** Amounts in minor units (pesewas). Null when the stay was not priced (request mode, no rates). */
    totalAmount: integer("total_amount"),
    depositDue: integer("deposit_due"),
    amountPaid: integer("amount_paid").notNull().default(0),
    pricing: jsonb("pricing").$type<PricingSnapshot>(),
    promotionId: uuid("promotion_id").references(() => promotions.id, { onDelete: "set null" }),
    specialRequests: text("special_requests"),
    arrivalTime: text("arrival_time"),
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    policyVersion: text("policy_version").notNull(),
    policyAcceptedAt: timestamp("policy_accepted_at", { withTimezone: true }).notNull(),
    /** SHA-256 of the guest's private lookup token. */
    accessTokenHash: text("access_token_hash").notNull(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    needsAttention: text("needs_attention"),
    internalNotes: text("internal_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("reservations_dates_idx").on(t.checkIn, t.checkOut),
    index("reservations_status_idx").on(t.status),
    index("reservations_guest_idx").on(t.guestId),
    index("reservations_hold_idx").on(t.holdExpiresAt),
  ],
);

/** Rooms opened for the party (informational for housekeeping / access). */
export const reservationItems = pgTable(
  "reservation_items",
  {
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => accommodationUnits.id, { onDelete: "restrict" }),
  },
  (t) => [primaryKey({ columns: [t.reservationId, t.unitId] })],
);

export const reservationGuests = pgTable("reservation_guests", {
  id: uuid("id").primaryKey().defaultRandom(),
  reservationId: uuid("reservation_id")
    .notNull()
    .references(() => reservations.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  isPrimary: boolean("is_primary").notNull().default(false),
});

/**
 * Authoritative inventory ledger. One row per (unit, night) claimed by an active
 * reservation. The primary key makes overlapping claims impossible at the database level.
 */
export const inventoryNights = pgTable(
  "inventory_nights",
  {
    unitId: uuid("unit_id")
      .notNull()
      .references(() => accommodationUnits.id, { onDelete: "restrict" }),
    night: date("night", { mode: "string" }).notNull(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.unitId, t.night] }), index("inventory_reservation_idx").on(t.reservationId)],
);

/** Date ranges closed to sale: manual blocks, maintenance and imported external bookings. */
export const availabilityBlocks = pgTable(
  "availability_blocks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    /** Null = applies to every unit of the property. */
    unitId: uuid("unit_id").references(() => accommodationUnits.id, { onDelete: "cascade" }),
    startDate: date("start_date", { mode: "string" }).notNull(),
    /** Exclusive end (the first night that is open again). */
    endDate: date("end_date", { mode: "string" }).notNull(),
    type: blockType("type").notNull(),
    reason: text("reason"),
    integrationId: uuid("integration_id").references(() => calendarIntegrations.id, { onDelete: "cascade" }),
    externalUid: text("external_uid"),
    /** Set when an imported block overlaps a direct reservation — needs manual resolution. */
    conflictReservationId: uuid("conflict_reservation_id").references(() => reservations.id, {
      onDelete: "set null",
    }),
    createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("blocks_dates_idx").on(t.propertyId, t.startDate, t.endDate),
    uniqueIndex("blocks_external_unique").on(t.integrationId, t.externalUid),
  ],
);

/* ───────────────────────── Pricing ───────────────────────── */

export const pricingRules = pgTable(
  "pricing_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    optionId: uuid("option_id")
      .notNull()
      .references(() => accommodationOptions.id, { onDelete: "cascade" }),
    kind: pricingRuleKind("kind").notNull(),
    name: text("name").notNull(),
    /** Nightly rate in minor units, for base/weekend/seasonal rules. */
    nightlyRate: integer("nightly_rate"),
    /** Per extra guest per night above option.baseGuests, minor units. */
    extraGuestFee: integer("extra_guest_fee").notNull().default(0),
    /** ISO weekdays this rule applies to (weekend rules). */
    weekdays: jsonb("weekdays").$type<number[]>(),
    startDate: date("start_date", { mode: "string" }),
    endDate: date("end_date", { mode: "string" }),
    /** Length-of-stay discounts. */
    minNights: smallint("min_nights"),
    percentOff: smallint("percent_off"),
    /** Higher wins when several rules match a night. */
    priority: smallint("priority").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("pricing_option_idx").on(t.optionId, t.kind)],
);

export const charges = pgTable("charges", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  /** Null = applies to every option. */
  optionId: uuid("option_id").references(() => accommodationOptions.id, { onDelete: "cascade" }),
  kind: chargeKind("kind").notNull(),
  basis: chargeBasis("basis").notNull(),
  name: text("name").notNull(),
  /** Minor units, or basis points (1/100 %) when basis = percent. */
  amount: integer("amount").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: smallint("sort_order").notNull().default(0),
});

export const promotions = pgTable(
  "promotions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    description: text("description").notNull(),
    percentOff: smallint("percent_off"),
    amountOff: integer("amount_off"),
    startsOn: date("starts_on", { mode: "string" }),
    endsOn: date("ends_on", { mode: "string" }),
    minNights: smallint("min_nights"),
    maxRedemptions: integer("max_redemptions"),
    redemptions: integer("redemptions").notNull().default(0),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("promotions_code_unique").on(sql`upper(${t.code})`)],
);

/* ───────────────────────── Payments ───────────────────────── */

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reservationId: uuid("reservation_id")
      .notNull()
      .references(() => reservations.id, { onDelete: "restrict" }),
    provider: text("provider").notNull(),
    reference: text("reference").notNull().unique(),
    kind: paymentKind("kind").notNull(),
    status: paymentStatus("status").notNull(),
    amount: integer("amount").notNull(),
    currency: text("currency").notNull(),
    channel: text("channel"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    providerResponse: jsonb("provider_response"),
    recordedBy: uuid("recorded_by").references(() => users.id, { onDelete: "set null" }),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("payments_reservation_idx").on(t.reservationId)],
);

export const refunds = pgTable("refunds", {
  id: uuid("id").primaryKey().defaultRandom(),
  paymentId: uuid("payment_id")
    .notNull()
    .references(() => payments.id, { onDelete: "restrict" }),
  amount: integer("amount").notNull(),
  status: refundStatus("status").notNull(),
  reason: text("reason"),
  providerReference: text("provider_reference"),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Idempotency ledger for inbound webhooks. */
export const webhookEvents = pgTable("webhook_events", {
  id: text("id").primaryKey(),
  provider: text("provider").notNull(),
  event: text("event").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
  error: text("error"),
});

/* ───────────────────────── Calendar sync ───────────────────────── */

export const calendarIntegrations = pgTable("calendar_integrations", {
  id: uuid("id").primaryKey().defaultRandom(),
  propertyId: uuid("property_id")
    .notNull()
    .references(() => properties.id, { onDelete: "cascade" }),
  /** Option whose units the imported events block; null = whole property. */
  optionId: uuid("option_id").references(() => accommodationOptions.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  provider: text("provider").notNull().default("airbnb"),
  /** Private import feed URL — never rendered publicly. */
  importUrl: text("import_url"),
  /** Secret token for this integration's public export feed. */
  exportToken: text("export_token").notNull().unique(),
  active: boolean("active").notNull().default(true),
  syncIntervalMinutes: smallint("sync_interval_minutes").notNull().default(60),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  lastStatus: syncStatus("last_status"),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const calendarSyncLogs = pgTable(
  "calendar_sync_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    integrationId: uuid("integration_id")
      .notNull()
      .references(() => calendarIntegrations.id, { onDelete: "cascade" }),
    trigger: text("trigger").notNull(),
    status: syncStatus("status").notNull(),
    eventsFound: integer("events_found").notNull().default(0),
    created: integer("created").notNull().default(0),
    updated: integer("updated").notNull().default(0),
    removed: integer("removed").notNull().default(0),
    conflicts: integer("conflicts").notNull().default(0),
    error: text("error"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (t) => [index("sync_logs_integration_idx").on(t.integrationId, t.startedAt)],
);

/* ───────────────────────── Communication ───────────────────────── */

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    reservationId: uuid("reservation_id").references(() => reservations.id, { onDelete: "set null" }),
    channel: text("channel").notNull().default("email"),
    template: text("template").notNull(),
    recipient: text("recipient").notNull(),
    subject: text("subject").notNull(),
    status: notificationStatus("status").notNull(),
    providerId: text("provider_id"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_reservation_idx").on(t.reservationId)],
);

export const contactEnquiries = pgTable("contact_enquiries", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  message: text("message").notNull(),
  checkIn: date("check_in", { mode: "string" }),
  checkOut: date("check_out", { mode: "string" }),
  guests: smallint("guests"),
  status: enquiryStatus("status").notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────────────────── Content ───────────────────────── */

export const policies = pgTable("policies", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  version: text("version").notNull(),
  /** Template text awaiting client/legal review. */
  draft: boolean("draft").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const faqs = pgTable("faqs", {
  id: uuid("id").primaryKey().defaultRandom(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

/** Keyed editable copy blocks (homepage sections, etc.). */
export const siteContent = pgTable("site_content", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, string>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
});

/* ───────────────────────── Operations ───────────────────────── */

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    details: jsonb("details"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt), index("audit_entity_idx").on(t.entity, t.entityId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
  count: integer("count").notNull(),
});

/** First-party, cookieless conversion events. No personal data is stored. */
export const analyticsEvents = pgTable(
  "analytics_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    path: text("path"),
    props: jsonb("props").$type<Record<string, string | number | boolean>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("analytics_name_created_idx").on(t.name, t.createdAt)],
);

/* ───────────────────────── Relations ───────────────────────── */

export const reservationRelations = relations(reservations, ({ one, many }) => ({
  guest: one(guests, { fields: [reservations.guestId], references: [guests.id] }),
  option: one(accommodationOptions, { fields: [reservations.optionId], references: [accommodationOptions.id] }),
  items: many(reservationItems),
  payments: many(payments),
}));

export const reservationItemRelations = relations(reservationItems, ({ one }) => ({
  reservation: one(reservations, { fields: [reservationItems.reservationId], references: [reservations.id] }),
  unit: one(accommodationUnits, { fields: [reservationItems.unitId], references: [accommodationUnits.id] }),
}));

export const paymentRelations = relations(payments, ({ one }) => ({
  reservation: one(reservations, { fields: [payments.reservationId], references: [reservations.id] }),
}));

export const guestRelations = relations(guests, ({ many }) => ({ reservations: many(reservations) }));

export const optionRelations = relations(accommodationOptions, ({ many }) => ({
  units: many(optionUnits),
  media: many(optionMedia),
  pricingRules: many(pricingRules),
}));

export const optionUnitRelations = relations(optionUnits, ({ one }) => ({
  option: one(accommodationOptions, { fields: [optionUnits.optionId], references: [accommodationOptions.id] }),
  unit: one(accommodationUnits, { fields: [optionUnits.unitId], references: [accommodationUnits.id] }),
}));

export const optionMediaRelations = relations(optionMedia, ({ one }) => ({
  option: one(accommodationOptions, { fields: [optionMedia.optionId], references: [accommodationOptions.id] }),
  media: one(mediaAssets, { fields: [optionMedia.mediaId], references: [mediaAssets.id] }),
}));

export const mediaRelations = relations(mediaAssets, ({ one }) => ({
  category: one(galleryCategories, { fields: [mediaAssets.categoryId], references: [galleryCategories.id] }),
}));

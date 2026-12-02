# Architecture

## Overview

One Next.js 16 application (App Router, Cache Components) backed by one PostgreSQL database. No
microservices. Optional third-party services degrade gracefully when not configured.

```
Browser ──► Next.js (Vercel Functions, Node runtime)
              ├─ Public site (static, cached, tag-revalidated)
              ├─ Booking APIs  /api/availability /api/quote /api/reservations
              ├─ Guest booking pages /booking/*
              ├─ Admin /admin/* (server-rendered, session + permission checks)
              ├─ Webhooks /api/payments/paystack/*   Calendar feed /api/calendar/:token
              └─ Scheduled job /api/cron/maintenance
                    │
                    ├─► PostgreSQL (Neon in production, Docker locally)
                    ├─► Paystack  (hosted checkout, verify API, signed webhooks)   optional
                    ├─► Resend    (transactional email)                            optional
                    ├─► Vercel Blob (uploaded media)                               optional
                    └─► Airbnb iCal feeds (import, HTTPS-only)                     optional
```

| Area | Location |
|---|---|
| Database schema & migrations | `src/db/schema.ts`, `drizzle/` |
| Booking engine (availability, pricing, holds, transitions) | `src/lib/booking/` |
| Payments | `src/lib/payments/` |
| Email | `src/lib/email/` |
| Calendar sync | `src/lib/ical/` |
| Auth & permissions | `src/lib/auth/` |
| Public content (cached) | `src/lib/site.ts` |
| Public pages | `src/app/(site)/` |
| Admin | `src/app/admin/` |
| API routes | `src/app/api/` |

## The booking model

Verified from the listing: guests book **the house for their party**; one en-suite bedroom is opened
per two guests; shared spaces (pool, Jacuzzi, living room, two kitchens, patios) belong to that party.

The data model separates three ideas so the arrangement can change without a rebuild:

- **Accommodation units** — physical, lockable spaces (each bedroom).
- **Accommodation options** — what a guest books ("The Residence"), mapped to a set of units, with
  base occupancy, maximum guests, guests-per-room and stay rules.
- **`exclusiveUse`** — when true (today), a booking locks **every** unit in the option (one party at a
  time) while recording which rooms are opened. If the client later sells floors or rooms separately,
  create additional options and set `exclusiveUse = false`; only allocated rooms are then locked.

## Double-booking prevention

Layered, with the database as the final authority:

1. **`inventory_nights`** — one row per (unit, night) for every active reservation. Its primary key
   `(unit_id, night)` makes two overlapping claims physically impossible, even under true parallelism.
2. **Per-property advisory lock** (`pg_advisory_xact_lock`) serialises reservation creation, block
   creation and confirmations, so checks and writes happen atomically.
3. **Re-validation inside the transaction** — rules, external/manual blocks and existing claims are
   checked again immediately before writing. Client-side availability is advisory only.
4. **Holds** — requests and payment attempts claim nights with an expiry; expired holds are released
   lazily on every availability check and by the scheduled job.
5. **Late payments** — if a payment succeeds after its hold expired and the nights were taken, the
   reservation is flagged for refund. It is never confirmed into a conflict.
6. **External calendars** — imported bookings become blocks; overlaps with direct reservations are
   flagged on the dashboard and calendar, never silently resolved.

Covered by `tests/integration/booking-engine.test.ts` (incl. 8 simultaneous attempts on the same dates),
`payments.test.ts` and `calendar-sync.test.ts`.

## Reservation lifecycle

```
pending ──► confirmed ──► checked_in ──► checked_out
   │  ▲         │
   ▼  │         ▼
awaiting_payment  cancelled ──► refunded
   │
   ▼
expired  (a verified late payment may re-confirm only if the nights are still free)
```

`pending`, `awaiting_payment`, `confirmed` and `checked_in` hold inventory. Every transition is audited.

## Pricing

Per night: highest-priority **seasonal** rate covering the night, else a **weekend** rate for that
weekday, else the **standard** rate — plus the extra-guest supplement above base occupancy. Then
length-of-stay discount, promotion code, fees, and taxes (percent taxes apply to accommodation + fees).
If any night has no rate, **no price is shown**: the booking becomes a free reservation request and
staff set the agreed price. The full breakdown is snapshotted onto the reservation.

## Payment modes

| Setting | Paystack configured | Result |
|---|---|---|
| Request | any | Free request, dates held `requestHoldHours`; staff confirm, then optionally send a payment request |
| Deposit / Full | no | Falls back to request mode |
| Deposit / Full | yes, stay priced | Dates held `paymentHoldMinutes`; guest redirected to Paystack; confirmed only after server-side verification |

## Caching and performance

Public pages are prerendered with `'use cache'` data tagged `site` (hourly lifetime). Every admin edit
that affects public content calls `updateTag("site")`, so changes appear immediately. Availability,
quotes, bookings and admin are always request-time. The hero is server-rendered and its entrance runs
in CSS (not JavaScript), so the headline and copy paint before hydration. The full-screen hero
photograph is the largest element: it is preloaded at high priority and sized per viewport. Lab LCP on
throttled mobile (Slow 4G, 4× CPU) is 2.6 s with CLS 0.00; measure again on the live CDN.

The visual system lives in `globals.css` tokens (linen paper, deep greens, sage accents; Cormorant
Garamond for display, Manrope for text) and a few house classes (`.btn`, `.btn-round`, `.eyebrow`,
`.numeral`, `.rule`), plus the shared components in `src/components/site/Section.tsx` (`Eyebrow`,
`SectionHeading`, `PageIntro`, `ArrowLink`). The homepage is a sequence of full-screen "cinema"
sections in `src/components/home/`: pinned sections use `position: sticky` inside a tall wrapper and
read their progress from `usePinProgress` (window scroll, measured per frame). Sections over dark
photographs set `data-header-tone="dark"` so the fixed header switches to light text; a pinned section
that changes tone mid-scroll dispatches `HEADER_TONE_EVENT`. With reduced motion every pinned section
renders as plain stacked panels.

## Reuse for future Sunleon projects

Reusable as-is: the booking engine (`src/lib/booking`), payments, iCal, email layout, auth/permissions,
admin kit (`src/components/admin`), and the motion/design primitives. Property-specific: copy,
`scripts/seed-content.ts`, design tokens in `globals.css`, and media. The schema already has a
`properties` table; it is intentionally *not* multi-tenant — fork per client and change the seed and tokens.

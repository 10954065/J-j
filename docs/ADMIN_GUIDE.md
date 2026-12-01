# Admin guide

Sign in at **/admin**. What you see depends on your role.

| Role | Can do |
|---|---|
| Super administrator | Everything, including the team |
| Property manager | Everything except managing the team |
| Reservation manager | Reservations, calendar & blocks, guests, enquiries, offline payments |
| Content manager | Page copy, FAQs, policies, media, enquiries |

## Daily routine (5 minutes)

1. **Overview** — check *Needs attention* (new requests, payment issues, calendar conflicts) and
   *Arrivals — next 14 days*.
2. **Enquiries** — reply by email, then *Mark responded*.
3. Before each arrival, confirm the guest's arrival time on the reservation.

## Reservations

**Statuses**: *Pending* (request — dates held, nothing paid) · *Awaiting payment* (dates held while the
guest pays) · *Confirmed* · *Checked in* · *Checked out* · *Cancelled* · *Expired* (hold lapsed, dates released) · *Refunded*.

**Handling a request**
1. Open it from Overview or Reservations.
2. If it has no price (no rates configured), enter the agreed total and deposit under *Set agreed price*.
3. Either **Confirm reservation** (you'll collect payment offline) or **Send payment request** (when
   online payment is live — the guest gets an email with a pay button; dates are held meanwhile).
4. Requests not answered within the request hold (default 24 h) expire and the dates reopen.

**Phone / WhatsApp / walk-in bookings** — *New booking*. Availability is checked exactly as online.
Tick *Confirm immediately* if agreed.

**Payments received offline** — on the reservation: *Record offline payment* with the amount and a
reference (e.g. MoMo transaction ID).

**Cancelling** — enter the reason, then *Cancel reservation*. Dates reopen immediately; the guest is
emailed. Refund money through Paystack (online payments) or your normal method (offline).

**Check-in / check-out** — use the buttons on the day so occupancy reports are accurate.

**Export** — Reservations → *Export CSV* (uses the current filters).

## Calendar & blocks

Month view of all bookings (with arrival markers) and blocks. To close dates for owner use or
maintenance: *Block dates* → first and last night → reason. Blocks cannot overlap an existing booking.
Pink "Airbnb" entries come from calendar sync; a ⚠ means it overlaps a direct booking — resolve it.

## Pricing & offers

- **Standard rate** — nightly price including the base number of guests (Booking settings), plus the
  per-extra-guest supplement.
- **Weekend rate** — applies on the nights you tick (default Friday and Saturday nights).
- **Seasonal rate** — a date range (e.g. Christmas); higher *priority* wins if seasons overlap.
- **Length-of-stay discount** — % off for stays of N+ nights.
- **Fees & taxes** — per stay, per night, per guest per night, or percentage.
- **Promotion codes** — % or fixed amount, optional dates, minimum nights and usage limit.

Without an active standard rate the site shows "Rates on request" and takes requests only.
Changes never alter existing reservations.

## Booking settings

Payment policy (request / deposit / full), deposit %, hold durations, minimum notice, booking window,
check-in/out times, contact details, map text and coordinates (only once verified), and each
accommodation's guest limits, minimum/maximum nights, arrival-day restrictions and description.

## Content & policies

Edit every block of page copy, the FAQs and the three policies. Policies are versioned; each booking
records the version the guest accepted. Untick *Draft* only after the client/legal review.

## Media library

Upload photographs (JPEG/PNG/WebP/AVIF, up to 15 MB — use originals ≥ 2400 px wide) or the hero film
(MP4/WebM, up to 100 MB; aim for 8–15 MB). Always write alt text describing what the photo shows.
**Featured** images lead the homepage; a featured video becomes the homepage film. Order with the
*Order* number. Keep the *Source / rights* note accurate.

## Calendar sync

See AIRBNB_SYNC.md.

## Reports

Monthly booked nights, occupancy, revenue received and new reservations; confirmed stays by source;
and the anonymous direct-booking funnel (searches → availability checks → reservations → payments,
plus WhatsApp clicks and enquiries).

## Team & audit

Super administrators add staff (temporary password ≥ 12 characters), change roles, deactivate leavers
and reset passwords — all of which sign the person out everywhere. The **Audit log** lists every
sensitive action with who and when.

## Guest privacy requests

Guest → *Erase personal data* removes name, email, phone and notes while keeping financial records.
Not possible while the guest has an active reservation.

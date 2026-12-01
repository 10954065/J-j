# Jay Jordans Apartments — Website & Direct Booking Platform

Premium hospitality website, direct reservation engine and property-management dashboard for
Jay Jordans Apartments, Aburi, Ghana. Built by Sunleon Router Enterprise.

## Stack

Next.js 16 (App Router, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion ·
PostgreSQL + Drizzle ORM · Paystack · Resend · Vitest · Playwright

## Quick start

```bash
docker compose up -d          # local Postgres on :5433 (also creates the test database)
cp .env.example .env          # then fill SESSION_SECRET (see comment in the file)
npm install
npm run db:migrate
npm run db:seed               # verified property content (no prices, no bookings)
npm run db:create-admin       # uses ADMIN_EMAIL / ADMIN_NAME / ADMIN_PASSWORD
npm run dev
```

> Windows note: npm's `.cmd` shims break when the project path contains `&`. Work from a path
> without special characters (e.g. a junction: `mklink /J E:\onion\jj "E:\onion\J & J"`).

## Tests

```bash
npm test            # unit + integration (real Postgres, incl. concurrent double-booking tests)
npm run test:e2e    # Playwright: desktop + mobile, booking flow, admin, permissions, axe accessibility
npm run typecheck && npm run lint
```

## What's included

- **Public site** — cinematic homepage, residence overview and detail, experiences, gallery with
  lightbox, location with map, contact, FAQ, policies; LodgingBusiness/FAQ structured data, sitemap.
- **Direct booking** — live availability calendar, transparent pricing, promotion codes, reservation
  requests or Paystack payment, guest booking pages, transactional email, WhatsApp hand-off.
- **Administration** — dashboard, reservations, calendar & blocks, pricing, settings, content,
  media, guests (with erasure), enquiries, Airbnb iCal sync, reports, team roles, audit log.

## Documentation

| Guide | For |
|---|---|
| [Launch checklist & outstanding decisions](docs/LAUNCH_CHECKLIST.md) | Everyone — start here |
| [Property information register](docs/PROPERTY_INFORMATION.md) | Verified facts and open questions |
| [Client asset requests & video brief](docs/CLIENT_ASSETS.md) | The client |
| [Admin guide](docs/ADMIN_GUIDE.md) | Property staff |
| [Payment setup (Paystack)](docs/PAYMENT_SETUP.md) | Client + developer |
| [Airbnb calendar sync](docs/AIRBNB_SYNC.md) | Property staff |
| [Installation & deployment](docs/DEPLOYMENT.md) | Developers |
| [Architecture](docs/ARCHITECTURE.md) | Developers |
| [Security & privacy](docs/SECURITY.md) | Developers + client |

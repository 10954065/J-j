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
npm run test:e2e    # Playwright browser tests
```

## Documentation

- [Property information register](docs/PROPERTY_INFORMATION.md) — verified facts, open questions
- More guides are added in `docs/` as each release lands.

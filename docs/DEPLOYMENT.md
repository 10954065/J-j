# Installation & deployment

## Local development

Requirements: Node.js 24+, Docker Desktop.

```bash
docker compose up -d                 # Postgres 17 on localhost:5433 (+ jayjordans_test database)
cp .env.example .env                 # set SESSION_SECRET (command in the file) and CRON_SECRET
npm install
npm run db:migrate
npm run db:seed                      # verified content only — no prices, no bookings
npm run db:seed:demo                 # optional: adds clearly-labelled DEMO rates (refuses non-local DBs)
ADMIN_EMAIL=you@example.com ADMIN_NAME="Your Name" ADMIN_PASSWORD='at-least-12-chars' npm run db:create-admin
npm run dev                          # http://localhost:3000 · admin at /admin
```

Windows: if the project path contains `&`, npm script shims fail. Use a junction such as
`mklink /J E:\onion\jj "E:\onion\J & J"` and run commands from it.

### Tests

```bash
npm test             # unit + integration against the jayjordans_test database
npm run test:e2e     # Playwright (desktop + Pixel 7); needs: create database jayjordans_e2e
npm run typecheck && npm run lint
```

The e2e suite starts its own dev server on port 3100 against an isolated database; stop any other
`next dev` for this folder first (Next allows one dev server per project).

## Recommended production setup (low running cost)

| Need | Service | Notes |
|---|---|---|
| Hosting | **Vercel** (Hobby to start, Pro when commercial terms require) | Next.js-native; static pages on the CDN |
| Database | **Neon** Postgres, region `aws-eu-central-1` or nearest to Accra available | Free tier is enough to launch; enable point-in-time restore on a paid plan |
| Email | **Resend** | Free tier ≈ 3,000 emails/month; verify the sending domain |
| Media | **Vercel Blob** | Only for files uploaded through the admin |
| Payments | **Paystack** | Per-transaction fees only |

### Steps

1. **Create the database** (Neon). Copy the *pooled* connection string.
2. **Create the Vercel project** from the GitHub repository. Framework preset: Next.js.
3. **Environment variables** (Production + Preview):

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | Neon pooled URL (`?sslmode=require`) |
   | `SESSION_SECRET` | 48+ random bytes, base64url |
   | `SITE_URL` | `https://your-domain` |
   | `CRON_SECRET` | 24+ random characters |
   | `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY` | test keys first — see PAYMENT_SETUP.md |
   | `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_ADMIN_NOTIFY` | after domain verification |
   | `BLOB_READ_WRITE_TOKEN` | created automatically when you add a Blob store |

4. **Migrate and seed** from your machine (once):
   ```bash
   DATABASE_URL="<neon url>" npm run db:migrate
   DATABASE_URL="<neon url>" npm run db:seed
   DATABASE_URL="<neon url>" ADMIN_EMAIL=… ADMIN_PASSWORD=… ADMIN_NAME=… npm run db:create-admin
   ```
   Never run `db:seed:demo` against production (the script refuses non-local hosts unless forced).
5. **Deploy.** Note: the build prerenders public pages, so `DATABASE_URL` must be reachable at build time.
6. **Domain**: add it in Vercel → Domains, set the DNS records Vercel shows, then update `SITE_URL`.
7. **Scheduled job**: `vercel.json` runs `/api/cron/maintenance` daily (the Hobby plan limit). For
   hourly calendar sync, also call it from a free external scheduler (e.g. cron-job.org) every 15–60
   minutes with header `Authorization: Bearer <CRON_SECRET>`.
8. **Paystack webhook** URL: `https://your-domain/api/payments/paystack/webhook`.

### Subsequent deployments

Push to `main`. Before deploying a schema change, run `npm run db:migrate` against production (or
add it to the build command once the team is comfortable: `npm run db:migrate && next build`).

## Backups

- Neon: enable point-in-time restore (paid plan) and take a manual branch snapshot before each migration.
- Weekly logical backup: `pg_dump "$DATABASE_URL" -Fc -f jayjordans-$(date +%F).dump`, stored off-site.
- Restore drill once per quarter into a temporary Neon branch.

## Monitoring

- Vercel → Observability for runtime errors and function logs; enable Vercel Analytics/Speed Insights if wanted.
- Admin dashboard → "Needs attention" (payment mismatches, late payments, calendar conflicts).
- Admin → Calendar sync → sync history (failed syncs show the error).
- Admin → reservation → Emails (sent / failed / skipped per message).

## Known development-only messages

With Cache Components, `next dev` may log "uncached data during prerendering" for admin pages that
are intentionally request-time. Production builds validate cleanly; the admin layout sets `instant = false`.

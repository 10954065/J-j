# Production launch checklist

## Status at handover (verified 1 December 2026)

| Check | Result |
|---|---|
| Unit + integration tests (`npm test`, real Postgres) | 74 passing — incl. 8 concurrent bookings for the same dates (exactly one succeeds), payment idempotency, late-payment safety, calendar sync |
| End-to-end browser tests (`npm run test:e2e`, desktop + Pixel 7) | 50 passing, 1 skipped by design — booking flow, admin, permissions, no horizontal overflow on 11 pages, axe WCAG 2.2 AA (no serious/critical issues) |
| Typecheck / lint / production build | Clean |
| Lighthouse (production build, mobile, localhost) | Home (editorial redesign): Accessibility 100 · Best Practices 100 · SEO 100. Reserve and Residence: 100 · 100 · 100 before the redesign, and they pass the axe scan in the e2e suite after it |
| Core Web Vitals (lab, home, Slow 4G + 4× CPU) | LCP 3.1 s · CLS 0.00. The framed photograph (29 KB on phones, high priority) is now the largest element; the previous dark hero measured 2.1 s because its headline painted first. Re-measure on the live CDN |
| Lighthouse Performance score | Not yet measured on the real host — measure after deployment (TTFB on Vercel's CDN will differ from localhost) |
| Live Paystack payment | **Not tested** — no keys yet. Server-side logic is covered by integration tests with verified-transaction fixtures |
| Live email delivery | **Not tested** — no Resend key yet. Messages are recorded as "skipped" |
| Live Airbnb sync | **Not connected** — no feed URL yet. Parser and sync tested with Airbnb-format fixtures |

## Outstanding client decisions (blockers marked ★)

1. ★ **Rooms offered**: exact bedrooms available to short-stay guests (sources say 5, 6, 7 and 9). The site models 7 named rooms, up to 12 guests, 1 room per 2 guests.
2. ★ **Direct rates**: standard, weekend, seasonal; guests included in base rate; extra-guest fee.
3. ★ **Payment policy**: request-only, deposit (what %) or full payment; balance due date.
4. ★ **Cancellation policy** for direct bookings (the drafted policy has placeholders).
5. ★ **Legal entity name**, liability wording, data-retention periods → complete Terms and Privacy (have them reviewed); untick *Draft*.
6. ★ **Contact details**: reservations email, phone, WhatsApp number.
7. ★ **Photo rights** confirmation (CLIENT_ASSETS.md).
8. Taxes/levies to charge and VAT registration status.
9. Exact address / verified coordinates and directions text (currently area-level only).
10. Minimum stay, arrival-day restrictions, booking window.
11. Can two separate parties ever stay at once (e.g. by floor)? The model supports it.
12. Policies on children (pool is ungated), pets, smoking location, bikes.
13. Nearby places to recommend, with verified travel times.
14. Domain name and DNS access; email sending domain.

## Go-live steps

- [ ] Neon production database created; `db:migrate`, `db:seed`, `db:create-admin` run (never `db:seed:demo`)
- [ ] Vercel env vars set (see DEPLOYMENT.md); `SITE_URL` = final domain
- [ ] Domain connected, HTTPS active
- [ ] Contact details, rates, payment policy, policies entered in the admin
- [ ] Policies reviewed and *Draft* unticked
- [ ] Resend domain verified; test email received for a request booking
- [ ] Paystack **test** booking end-to-end; then live keys with client approval; one real low-value booking refunded
- [ ] Airbnb import + export connected; *Sync now* succeeds; scheduled job verified in sync history
- [ ] Original photographs / hero film uploaded with alt text and rights notes
- [ ] Staff accounts created with correct roles; temporary passwords changed
- [ ] Google Search Console: verify domain, submit `/sitemap.xml`
- [ ] Google Business Profile updated with the website link
- [ ] Instagram bio link updated to the website
- [ ] Lighthouse run on the live domain (record the Performance score)
- [ ] Database backup schedule confirmed; restore drill booked
- [ ] Handover walkthrough with the operations team (ADMIN_GUIDE.md)

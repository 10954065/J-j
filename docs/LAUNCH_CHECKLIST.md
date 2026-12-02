# Production launch checklist

## Status at handover (verified 1 December 2026)

| Check | Result |
|---|---|
| Unit + integration tests (`npm test`, real Postgres) | 74 passing — incl. 8 concurrent bookings for the same dates (exactly one succeeds), payment idempotency, late-payment safety, calendar sync |
| End-to-end browser tests (`npm run test:e2e`, desktop + Pixel 7) | 50 passing, 1 skipped by design — booking flow, admin, permissions, no horizontal overflow on 11 pages, axe WCAG 2.2 AA (no serious/critical issues) |
| Typecheck / lint / production build | Clean |
| Lighthouse (production build, mobile, localhost) | Home (cinema redesign): Accessibility 100 · Best Practices 100 · SEO 100. All other public pages pass the axe WCAG 2.2 AA scan in the e2e suite |
| Core Web Vitals (lab, home, Slow 4G + 4× CPU) | LCP 2.6 s · CLS 0.00. The full-screen hero photograph (high priority, preloaded) is the largest element. Re-measure on the live CDN |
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
- [ ] Google Search Console: verify the domain (set `GOOGLE_SITE_VERIFICATION` or use DNS), submit `/sitemap.xml`, request indexing of `/`, `/residence`, `/experiences`, `/location`
- [ ] Bing Webmaster Tools: verify (`BING_SITE_VERIFICATION`) and submit the sitemap
- [ ] Lighthouse run on the live domain (record the Performance score)
- [ ] Share preview checked: paste the live URL into WhatsApp and the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) — the Jay Jordans card should appear
- [ ] Rich results: test the homepage in [Google's Rich Results Test](https://search.google.com/test/rich-results) (LodgingBusiness)

## Ranking for "villa / apartments in Aburi"

The site now targets these searches in titles, descriptions, headings, the location and things-to-do
content and structured data. No one can guarantee first place; for a local search like this, what
moves the result most is off-site:

- [ ] **Google Business Profile** (biggest factor for "in Aburi" searches and Google Maps): category *Villa* or *Holiday apartment rental*, exact map pin, the website link, opening hours "Open 24 hours", 20+ photos, the amenities (pool, hot tub, parking, Wi-Fi) and activities (quad biking, bikes)
- [ ] Ask every guest for a **Google review** after check-out (a short link in the thank-you email/WhatsApp); reply to each one
- [ ] Enter the **verified coordinates** in the admin (Property → latitude/longitude) so the site's structured data carries the exact location
- [ ] Use the same name, phone and locality everywhere: website, Google, Airbnb, Booking.com, Instagram, Facebook
- [ ] Link to the website from the Airbnb/Booking.com profiles where allowed, Instagram and Facebook bios, and any Ghana travel directories or blogs that list Aburi stays
- [ ] Post new photos/reels regularly (quad biking, pool evenings) with "Aburi" in the caption, linking to the site
- [ ] Database backup schedule confirmed; restore drill booked
- [ ] Handover walkthrough with the operations team (ADMIN_GUIDE.md)

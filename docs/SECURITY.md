# Security & privacy

## Controls in place

| Area | Control |
|---|---|
| Admin authentication | argon2id password hashes; 12-character minimum; opaque random session tokens stored only as SHA-256 hashes; httpOnly, SameSite=Lax, Secure cookies; 12-hour sessions; sessions revoked on role change, deactivation and password reset |
| Brute force | Login rate-limited per IP and per account (DB-backed, works across serverless instances); unknown users verified against a dummy hash to equalise timing; failures audited |
| Authorisation | Role → permission matrix (`src/lib/auth/permissions.ts`) enforced on the server in every admin page, action and export route. The proxy gate is only a convenience redirect |
| CSRF | Server Actions use Next.js origin checks; JSON APIs require a same-origin `Origin` header; cookies are SameSite=Lax |
| Input validation | Zod schemas on every API, action and form; dates and amounts re-validated server-side |
| Guest booking access | Unguessable token emailed to the guest, exchanged for a signed device cookie; token never stays in the URL; lookup by reference + email with a generic error (no enumeration) and rate limiting |
| Payments | Hosted checkout; secret key server-only; server-side verification; signed, idempotent webhooks; amount/currency checks |
| Files | Uploads require permission; type checked by magic bytes; size limits; random names; stored in Vercel Blob |
| Outbound requests | Calendar import limited to public HTTPS hosts (no localhost / IP literals / credentials), size and time limits |
| Output | React escaping; policy Markdown rendered to elements (no raw HTML); JSON-LD `<` escaped; email templates escape all values; CSV export neutralises formula injection |
| Headers | CSP, HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy; `X-Powered-By` removed |
| Secrets | Only in environment variables; `.env*` ignored by git; env validated at runtime |
| Audit | Sign-ins, status changes, payments, price/content/settings edits, exports, user management |

### CSP trade-off

`script-src` allows `'unsafe-inline'` because statically cached pages cannot carry per-request nonces.
All other sources are restricted to self plus Google Maps (embed) and Vercel Blob (media).

## Personal data

- Collected: lead guest name, email, phone, optional country, stay details, requests; enquiry details.
- Not collected: card or mobile-money details (Paystack), IP addresses (only hashed for rate limiting),
  analytics identifiers (events are cookieless and anonymous — no consent banner needed for them).
- **Erasure**: Admin → Guest → *Erase personal data* (blocked while a reservation is active). Financial
  records remain, without identity.
- **Retention**: set periods in the privacy policy (placeholders) and review yearly. Suggested: reservation
  and payment records 6 years (accounting), enquiries 12 months.
- Ghana Data Protection Act, 2012 (Act 843): the client should confirm whether registration with the Data
  Protection Commission is required and have the privacy policy reviewed.

## Operational checklist

- Use a unique, long password for every staff account; remove leavers immediately (Team → untick Active).
- Rotate `SESSION_SECRET` only if compromised (signs everyone out).
- Rotate the Paystack secret key and webhook URL if exposed; rotate `CRON_SECRET` yearly.
- Review the audit log monthly.
- Keep dependencies updated (`npm audit`, monthly).

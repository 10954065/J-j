# Payment setup (Paystack)

Online payment is **off** until Paystack keys are configured. Until then every booking is a free
reservation request, staff confirm it, and offline payments (mobile money, bank transfer, cash) are
recorded in the admin.

## 1. Account

1. Create a Paystack business account for Ghana and complete **business verification** (registration
   documents, director ID, settlement bank or mobile-money account).
2. In Settings → Preferences, confirm the **payment channels** activated on the account (card, mobile
   money, bank transfer). The site uses Paystack's hosted checkout, so the guest sees whatever channels
   the account has enabled.
3. Currency: GHS.

## 2. Test mode first

1. Settings → API Keys & Webhooks: copy the **test** secret (`sk_test_…`) and public (`pk_test_…`) keys.
2. Add them to Vercel environment variables `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY`. Redeploy.
3. Set the **Test webhook URL**: `https://your-domain/api/payments/paystack/webhook`.
4. Admin → Booking settings → Payment policy: choose *Deposit* (and %) or *Full*.
5. Admin → Pricing: make sure a standard rate exists (unpriced stays always stay in request mode).
6. Make a test booking with Paystack's test cards / test mobile money. Check:
   - the guest returns to their booking page showing "payment verified";
   - the reservation is **Confirmed** and "Paid" equals the deposit;
   - Admin → reservation shows the Paystack reference and audit entry `payment.success`;
   - abandoning checkout leaves the reservation *awaiting payment* until the hold expires.

## 3. Go live (requires the client's written approval)

1. Swap to the **live** keys (`sk_live_…`, `pk_live_…`) in Production only; keep test keys in Preview.
2. Set the **Live webhook URL** to the same endpoint.
3. Make one small real booking and refund it from the Paystack dashboard.

## How it is secured

- Secret key stays on the server; the browser only ever sees Paystack's hosted page.
- Card / mobile-money details never touch this system.
- A reservation is confirmed **only** after the server calls Paystack's verify API — never because the
  browser returned from checkout.
- Webhooks are accepted only with a valid HMAC-SHA512 signature, are recorded for idempotency, and
  are then re-verified via the API. Duplicate deliveries do nothing.
- Amount and currency must match what was requested; mismatches are flagged, not confirmed.
- Late payments for dates that were taken meanwhile are flagged for refund — never double-booked.

## Refunds

Process refunds in the Paystack dashboard (Transactions → Refund), then in the admin cancel the
reservation with the reason. (Automated refunds from the admin are prepared in code —
`createRefund` in `src/lib/payments/paystack.ts` — and can be switched on once the client confirms the
refund policy.)

## Balances

Confirmed guests with an outstanding balance see a "Pay balance" button on their booking page.
Staff can also record offline payments on the reservation.

"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { PricingSnapshot } from "@/db/schema";
import { formatStayDate } from "@/lib/booking/dates";
import { formatMoney } from "@/lib/booking/money";
import { stayEnquiryMessage, whatsappLink } from "@/lib/contact";
import { track } from "@/lib/track";
import { PriceSummary } from "./PriceSummary";
import { StayCalendar, type AvailabilityData } from "./StayCalendar";

export type BookingOption = { slug: string; name: string; maxGuests: number; summary: string };

type Props = {
  options: BookingOption[];
  initial: { optionSlug?: string; checkIn?: string; checkOut?: string; adults?: number; children?: number };
  paymentMode: "request" | "deposit" | "full";
  depositPercent: number;
  onlinePayment: boolean;
  whatsappNumber: string | null;
};

type Quote = { priced: true; snapshot: PricingSnapshot } | { priced: false; reason: string };
type QuoteState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; available: boolean; message?: string; nights: number; rooms: number; quote: Quote | null }
  | { status: "error"; message: string };

const STEPS = ["Your stay", "Your details", "Review & confirm"] as const;
const EASE = [0.22, 1, 0.36, 1] as const;

export function BookingFlow({ options, initial, paymentMode, depositPercent, onlinePayment, whatsappNumber }: Props) {
  const id = useId();
  const [step, setStep] = useState(0);
  const [optionSlug, setOptionSlug] = useState(initial.optionSlug && options.some((o) => o.slug === initial.optionSlug) ? initial.optionSlug : options[0]?.slug);
  const option = options.find((o) => o.slug === optionSlug) ?? options[0];
  // Results are stored with the input they belong to; anything stale is ignored during render.
  const [availabilityState, setAvailabilityState] = useState<{ slug: string; data: AvailabilityData | null; error: string | null } | null>(null);
  const availability = availabilityState?.slug === optionSlug ? availabilityState.data : null;
  const availabilityError = availabilityState?.slug === optionSlug ? availabilityState.error : null;
  const [checkIn, setCheckIn] = useState<string | null>(initial.checkIn ?? null);
  const [checkOut, setCheckOut] = useState<string | null>(initial.checkOut ?? null);
  const [adults, setAdults] = useState(Math.min(Math.max(initial.adults ?? 2, 1), option?.maxGuests ?? 12));
  const [children, setChildren] = useState(initial.children ?? 0);
  const [promoInput, setPromoInput] = useState("");
  const [promoCode, setPromoCode] = useState<string | null>(null);
  const [quoteState, setQuoteState] = useState<{ key: string; value: QuoteState } | null>(null);
  const [guest, setGuest] = useState({ firstName: "", lastName: "", email: "", phone: "", country: "", marketingConsent: false });
  const [arrivalTime, setArrivalTime] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);

  const guests = adults + children;
  const maxGuests = option?.maxGuests ?? 12;

  // Load unavailable nights for the selected option.
  useEffect(() => {
    if (!optionSlug) return;
    const controller = new AbortController();
    fetch(`/api/availability?option=${encodeURIComponent(optionSlug)}`, { signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Unable to load availability");
        return r.json() as Promise<AvailabilityData>;
      })
      .then((data) => {
        setAvailabilityState({ slug: optionSlug, data, error: null });
        // Drop pre-filled dates that are no longer valid.
        setCheckIn((ci) => (ci && (ci < data.earliestCheckIn || data.unavailable.includes(ci)) ? null : ci));
      })
      .catch((e: unknown) => {
        if (!controller.signal.aborted) setAvailabilityState({ slug: optionSlug, data: null, error: e instanceof Error ? e.message : "Unable to load availability" });
      });
    return () => controller.abort();
  }, [optionSlug]);

  // Authoritative availability + price for the chosen stay.
  const quoteKey = optionSlug && checkIn && checkOut ? JSON.stringify([optionSlug, checkIn, checkOut, adults, children, promoCode]) : null;
  const quote: QuoteState = !quoteKey ? { status: "idle" } : quoteState?.key === quoteKey ? quoteState.value : { status: "loading" };

  useEffect(() => {
    if (!quoteKey) return;
    const controller = new AbortController();
    const setQuote = (value: QuoteState) => setQuoteState({ key: quoteKey, value });
    const timer = setTimeout(() => {
      fetch("/api/quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ optionSlug, checkIn, checkOut, adults, children, promoCode }),
        signal: controller.signal,
      })
        .then(async (r) => {
          const data = await r.json();
          if (!r.ok && !("available" in data)) throw new Error(data.error ?? "Unable to check availability");
          setQuote({ status: "ready", available: Boolean(data.available), message: data.message, nights: data.nights ?? 0, rooms: data.rooms ?? 0, quote: data.quote ?? null });
          track("availability_check", { available: Boolean(data.available), nights: data.nights ?? 0, guests: adults + children });
        })
        .catch((e: unknown) => {
          if (!controller.signal.aborted) setQuote({ status: "error", message: e instanceof Error ? e.message : "Unable to check availability" });
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [quoteKey, optionSlug, checkIn, checkOut, adults, children, promoCode]);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  const ready = quote.status === "ready" && quote.available;
  const snapshot = quote.status === "ready" && quote.quote?.priced ? quote.quote.snapshot : null;
  const paysNow = onlinePayment && paymentMode !== "request" && Boolean(snapshot);
  const depositLabel = paysNow && paymentMode === "deposit" ? `Due now (${depositPercent}% deposit)` : null;
  const detailsValid = guest.firstName.trim() && guest.lastName.trim() && /\S+@\S+\.\S+/.test(guest.email) && guest.phone.trim().length >= 7;
  const whatsapp = useMemo(
    () => whatsappLink(whatsappNumber, stayEnquiryMessage({ checkIn: checkIn ?? undefined, checkOut: checkOut ?? undefined, guests })),
    [whatsappNumber, checkIn, checkOut, guests],
  );

  function goTo(next: number) {
    if (next === 1 && !started.current) {
      started.current = true;
      track("reservation_start", { guests, nights: quote.status === "ready" ? quote.nights : 0 });
    }
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    if (!checkIn || !checkOut || !optionSlug) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch("/api/reservations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          optionSlug,
          checkIn,
          checkOut,
          adults,
          children,
          promoCode,
          guest,
          arrivalTime: arrivalTime || null,
          specialRequests: specialRequests || null,
          acceptPolicies: accepted,
          website: honeypot,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "We could not complete your reservation.");
      track("reservation_complete", { status: data.status, guests });
      if (data.status === "awaiting_payment") track("payment_start", {});
      window.location.assign(data.redirect);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "We could not complete your reservation.");
      setSubmitting(false);
    }
  }

  const stayLine =
    checkIn && checkOut ? `${formatStayDate(checkIn)} → ${formatStayDate(checkOut)}` : checkIn ? `${formatStayDate(checkIn)} → choose departure` : "Choose your dates";

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-14 lg:gap-y-0">
      <div className="order-1 lg:order-none lg:col-span-7 lg:row-start-1 xl:col-span-8">
        <ol className="mb-10 flex gap-2" aria-label="Booking progress">
          {STEPS.map((label, i) => (
            <li key={label} className="flex-1">
              <span className={`block h-0.5 origin-left transition-colors duration-500 ${i <= step ? "bg-ink" : "bg-ink/15"}`} />
              <span className={`mt-3 block text-xs font-semibold uppercase tracking-[0.14em] ${i === step ? "text-ink" : "text-muted"}`} aria-current={i === step ? "step" : undefined}>
                <span className="sr-only">Step {i + 1}: </span>
                {label}
              </span>
            </li>
          ))}
        </ol>

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, ease: EASE }}>
            {step === 0 && (
              <section aria-labelledby={`${id}-h`}>
                <h2 id={`${id}-h`} ref={heading} tabIndex={-1} className="font-display text-title outline-none">
                  When would you like to stay?
                </h2>

                {options.length > 1 && (
                  <fieldset className="mt-8">
                    <legend className="eyebrow text-muted">Accommodation</legend>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      {options.map((o) => (
                        <label key={o.slug} className={`cursor-pointer rounded-xl p-4 ring-1 transition ${o.slug === optionSlug ? "bg-sand ring-ink" : "ring-ink/15 hover:ring-ink/40"}`}>
                          <input type="radio" name="option" className="sr-only" checked={o.slug === optionSlug} onChange={() => { setOptionSlug(o.slug); setCheckIn(null); setCheckOut(null); }} />
                          <span className="font-display text-xl">{o.name}</span>
                          <span className="mt-1 block text-sm text-muted">Up to {o.maxGuests} guests</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                <div className="mt-8 grid gap-4 sm:grid-cols-2">
                  <GuestStepper label="Adults" hint="Age 13+" value={adults} min={1} max={maxGuests - children} onChange={setAdults} />
                  <GuestStepper label="Children" hint="Age 0–12" value={children} min={0} max={maxGuests - adults} onChange={setChildren} />
                </div>
                <p className="mt-3 text-sm text-muted">
                  {option?.name} welcomes up to {maxGuests} guests. One en-suite bedroom is opened for every two guests.
                </p>

                <div className="mt-10 rounded-2xl bg-paper p-4 ring-1 ring-ink/10 sm:p-6">
                  {availabilityError ? (
                    <p role="alert" className="text-danger">{availabilityError}</p>
                  ) : !availability ? (
                    <p className="py-16 text-center text-sm text-muted" aria-live="polite">Loading availability…</p>
                  ) : (
                    <StayCalendar availability={availability} checkIn={checkIn} checkOut={checkOut} onChange={(a, b) => { setCheckIn(a); setCheckOut(b); }} />
                  )}
                </div>
              </section>
            )}

            {step === 1 && (
              <section aria-labelledby={`${id}-h`}>
                <h2 id={`${id}-h`} ref={heading} tabIndex={-1} className="font-display text-title outline-none">
                  Who is the lead guest?
                </h2>
                <p className="mt-3 text-graphite">We use these details only to manage your stay.</p>
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field label="First name" autoComplete="given-name" value={guest.firstName} onChange={(v) => setGuest({ ...guest, firstName: v })} required />
                  <Field label="Last name" autoComplete="family-name" value={guest.lastName} onChange={(v) => setGuest({ ...guest, lastName: v })} required />
                  <Field label="Email" type="email" autoComplete="email" value={guest.email} onChange={(v) => setGuest({ ...guest, email: v })} required />
                  <Field label="Phone / WhatsApp" type="tel" autoComplete="tel" value={guest.phone} onChange={(v) => setGuest({ ...guest, phone: v })} required hint="Include your country code, e.g. +233" />
                  <Field label="Country of residence" autoComplete="country-name" value={guest.country} onChange={(v) => setGuest({ ...guest, country: v })} />
                  <Field label="Expected arrival time" value={arrivalTime} onChange={setArrivalTime} hint="Check-in from 2:00 PM" />
                </div>
                <label className="mt-5 block">
                  <span className="text-sm font-medium">Anything we should prepare?</span>
                  <textarea value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} rows={4} maxLength={1500} className="mt-2 w-full rounded-xl bg-paper p-4 ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre" />
                </label>
                <label className="absolute left-[-9999px]" aria-hidden>
                  Website
                  <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </label>
                <label className="mt-5 flex items-start gap-3 text-sm text-graphite">
                  <input type="checkbox" checked={guest.marketingConsent} onChange={(e) => setGuest({ ...guest, marketingConsent: e.target.checked })} className="mt-1 h-4 w-4 accent-ink" />
                  Send me occasional news and offers from Jay Jordans. (Optional — unsubscribe any time.)
                </label>
              </section>
            )}

            {step === 2 && checkIn && checkOut && (
              <section aria-labelledby={`${id}-h`}>
                <h2 id={`${id}-h`} ref={heading} tabIndex={-1} className="font-display text-title outline-none">
                  Review your reservation
                </h2>
                <dl className="mt-8 grid gap-px overflow-hidden rounded-2xl bg-ink/10 ring-1 ring-ink/10 sm:grid-cols-2">
                  {[
                    ["Accommodation", option?.name ?? ""],
                    ["Guests", `${adults} adult${adults === 1 ? "" : "s"}${children ? `, ${children} child${children === 1 ? "" : "ren"}` : ""}`],
                    ["Arrive", `${formatStayDate(checkIn)} · from 2:00 PM`],
                    ["Depart", `${formatStayDate(checkOut)} · by 11:00 AM`],
                    ["Lead guest", `${guest.firstName} ${guest.lastName}`],
                    ["Contact", `${guest.email} · ${guest.phone}`],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-paper p-5">
                      <dt className="eyebrow text-muted">{k}</dt>
                      <dd className="mt-2 wrap-break-word">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-8 rounded-2xl bg-sand p-5 text-sm leading-relaxed text-graphite">
                  <p className="font-semibold text-ink">House rules</p>
                  <ul className="mt-2 list-disc space-y-1 pl-5">
                    <li>The number of overnight guests must match your booking.</li>
                    <li>Parties and events are not permitted.</li>
                    <li>The pool and Jacuzzi are not gated — children must be supervised.</li>
                  </ul>
                </div>
                <label className="mt-6 flex items-start gap-3 text-sm">
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-1 h-4 w-4 accent-ink" required />
                  <span>
                    I accept the{" "}
                    <Link href="/legal/terms" target="_blank" className="underline underline-offset-2">terms & conditions</Link>{" "}
                    and{" "}
                    <Link href="/legal/cancellation" target="_blank" className="underline underline-offset-2">cancellation policy</Link>, and I have read the{" "}
                    <Link href="/legal/privacy" target="_blank" className="underline underline-offset-2">privacy policy</Link>.
                  </span>
                </label>
                {submitError && (
                  <p role="alert" className="mt-6 rounded-xl bg-danger/10 p-4 text-sm text-danger">
                    {submitError}{" "}
                    {submitError.includes("no longer available") && (
                      <button type="button" className="underline" onClick={() => { setCheckIn(null); setCheckOut(null); goTo(0); }}>
                        Choose new dates
                      </button>
                    )}
                  </p>
                )}
              </section>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="order-3 flex flex-col-reverse gap-3 border-t border-ink/10 pt-8 lg:order-none sm:flex-row sm:items-center sm:justify-between lg:col-span-7 lg:row-start-2 lg:mt-10 xl:col-span-8">
          {step > 0 ? (
            <button type="button" onClick={() => goTo(step - 1)} className="h-12 rounded-full px-6 text-sm font-semibold ring-1 ring-ink/20 hover:bg-sand">
              Back
            </button>
          ) : (
            <span />
          )}
          {step === 0 && (
            <button type="button" disabled={!ready} onClick={() => goTo(1)} className="h-13 rounded-full bg-ink px-8 text-sm font-semibold text-ivory transition hover:bg-forest disabled:cursor-not-allowed disabled:opacity-40">
              Continue
            </button>
          )}
          {step === 1 && (
            <button type="button" disabled={!detailsValid} onClick={() => goTo(2)} className="h-13 rounded-full bg-ink px-8 text-sm font-semibold text-ivory transition hover:bg-forest disabled:cursor-not-allowed disabled:opacity-40">
              Review reservation
            </button>
          )}
          {step === 2 && (
            <button type="button" disabled={!accepted || submitting || !ready} onClick={submit} className="h-13 rounded-full bg-ochre px-8 text-sm font-semibold text-ink transition hover:bg-ink hover:text-ivory disabled:cursor-not-allowed disabled:opacity-50">
              {submitting ? "One moment…" : paysNow ? "Continue to secure payment" : "Send reservation request"}
            </button>
          )}
      </div>

      <aside className="order-2 lg:order-none lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 xl:col-span-4 xl:col-start-9" aria-label="Reservation summary">
        <div className="rounded-2xl bg-ink p-6 text-ivory lg:sticky lg:top-28 md:p-8">
          <p className="eyebrow text-ochre">{option?.name}</p>
          <p className="mt-3 font-display text-2xl leading-tight">{stayLine}</p>
          <p className="mt-1 text-sm text-ivory/70">
            {guests} guest{guests === 1 ? "" : "s"}
            {quote.status === "ready" && quote.available && ` · ${quote.nights} night${quote.nights === 1 ? "" : "s"} · ${quote.rooms} bedroom${quote.rooms === 1 ? "" : "s"}`}
          </p>
          <div className="mt-6 rounded-xl bg-paper p-5 text-ink" aria-live="polite">
            {quote.status === "idle" && <p className="text-sm text-muted">Choose dates to see availability and pricing.</p>}
            {quote.status === "loading" && <p className="text-sm text-muted">Checking availability…</p>}
            {quote.status === "error" && <p className="text-sm text-danger">{quote.message}</p>}
            {quote.status === "ready" && !quote.available && <p className="text-sm text-danger">{quote.message ?? "Those dates are not available."}</p>}
            {quote.status === "ready" && quote.available && (
              <>
                <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-success">
                  <span aria-hidden className="h-2 w-2 rounded-full bg-success" /> Available
                </p>
                <PriceSummary snapshot={snapshot} nights={quote.nights} depositLabel={depositLabel} unpricedMessage={quote.quote && !quote.quote.priced ? quote.quote.reason : undefined} />
              </>
            )}
          </div>

          {snapshot && (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setPromoCode(promoInput.trim() || null);
              }}
            >
              <label htmlFor={`${id}-promo`} className="sr-only">Promotion code</label>
              <input id={`${id}-promo`} value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Promotion code" className="h-11 min-w-0 flex-1 rounded-full bg-ivory/10 px-4 text-sm text-ivory placeholder:text-ivory/50 focus:outline-none focus:ring-2 focus:ring-ochre" />
              <button type="submit" className="h-11 rounded-full px-4 text-sm ring-1 ring-ivory/30 hover:bg-ivory/10">Apply</button>
            </form>
          )}

          <p className="mt-6 text-xs leading-relaxed text-ivory/70">
            {paysNow
              ? `Payments are processed securely by Paystack — we never see your card or mobile-money details. Your dates are held while you pay.${depositLabel && snapshot ? ` Balance of ${formatMoney(snapshot.total - snapshot.depositDue, snapshot.currency)} is due before arrival.` : ""}`
              : "This is a reservation request: your dates are held while our team confirms personally. Nothing is charged now."}
          </p>
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { from: "reserve" })} className="mt-4 inline-block text-sm underline underline-offset-4 hover:text-ochre">
              Prefer to talk? Message us on WhatsApp
            </a>
          )}
        </div>
      </aside>
    </div>
  );
}

function GuestStepper({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl px-5 py-4 ring-1 ring-ink/15">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-xs text-muted">{hint}</p>
      </div>
      <div className="flex items-center gap-4">
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="h-10 w-10 rounded-full ring-1 ring-ink/25 hover:bg-sand disabled:opacity-30">−</button>
        <span className="w-6 text-center tabular-nums" aria-live="polite" aria-label={`${value} ${label.toLowerCase()}`}>{value}</span>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="h-10 w-10 rounded-full ring-1 ring-ink/25 hover:bg-sand disabled:opacity-30">+</button>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", autoComplete, required, hint }: { label: string; value: string; onChange: (v: string) => void; type?: string; autoComplete?: string; required?: boolean; hint?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label} {required && <span aria-hidden className="text-ochre-deep">*</span>}
      </label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required={required} aria-describedby={hint ? `${id}-hint` : undefined} className="mt-2 h-12 w-full rounded-xl bg-paper px-4 ring-1 ring-ink/15 focus:outline-none focus:ring-2 focus:ring-ochre" />
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

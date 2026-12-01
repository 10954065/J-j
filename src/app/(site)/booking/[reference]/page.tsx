import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { accommodationOptions, guests, payments, reservations } from "@/db/schema";
import { integrations } from "@/env";
import { PayButton } from "@/components/booking/PayButton";
import { PriceSummary } from "@/components/booking/PriceSummary";
import { hasBookingAccess } from "@/lib/booking/access";
import { formatStayDate } from "@/lib/booking/dates";
import { formatMoney } from "@/lib/booking/money";
import { stayEnquiryMessage, whatsappLink } from "@/lib/contact";
import { STATUS_LABELS } from "@/lib/email/notify";
import { amountDue } from "@/lib/payments/service";
import { getProperty } from "@/lib/site";

export const metadata: Metadata = { title: "Your booking", robots: { index: false, follow: false } };

const BANNERS: Record<string, { tone: string; text: string }> = {
  success: { tone: "bg-success/10 text-success", text: "Thank you — your payment has been verified." },
  failed: { tone: "bg-danger/10 text-danger", text: "Your payment was not completed and nothing was taken. You can try again below while your dates are held." },
  pending: { tone: "bg-sand text-ink", text: "We are confirming your payment with Paystack. Refresh this page in a minute to see the result." },
  retry: { tone: "bg-sand text-ink", text: "We could not open the payment page just now. Your dates are held — please try again below." },
};

const HEADLINES: Record<string, (name: string) => string> = {
  confirmed: (name) => `See you soon, ${name}.`,
  pending: (name) => `Thank you, ${name}. We have your request.`,
  awaiting_payment: () => "Your dates are on hold.",
};

const EXPLANATIONS: Record<string, string> = {
  pending: "Your dates are held while our team reviews your request. We will confirm personally by email — nothing has been charged.",
  awaiting_payment: "Complete payment to confirm. The hold is released automatically if payment is not completed.",
  confirmed: "Your stay is confirmed. Directions and arrival details will be sent before your stay.",
  expired: "This hold has expired and the dates were released. You are welcome to make a new reservation.",
  cancelled: "This reservation has been cancelled.",
};

function AccessRequired({ reference }: { reference: string }) {
  return (
    <div className="max-w-xl">
      <h1 className="font-display text-headline">Find your booking</h1>
      <p className="mt-5 text-graphite">For your privacy, please open this booking from your confirmation email or confirm your email address.</p>
      <Link href={`/booking/lookup?ref=${encodeURIComponent(reference)}`} className="mt-8 inline-flex h-12 items-center bg-ink px-7 text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-ivory">
        Look up my booking
      </Link>
    </div>
  );
}

async function BookingDetails({ params, searchParams }: PageProps<"/booking/[reference]">) {
  const [{ reference }, query] = await Promise.all([params, searchParams]);
  if (!/^JJ-[A-Z0-9]{6}$/.test(reference) || !(await hasBookingAccess(reference))) return <AccessRequired reference={reference} />;

  const [row] = await db
    .select({ r: reservations, g: guests, o: accommodationOptions })
    .from(reservations)
    .innerJoin(guests, eq(guests.id, reservations.guestId))
    .innerJoin(accommodationOptions, eq(accommodationOptions.id, reservations.optionId))
    .where(eq(reservations.reference, reference));
  if (!row) return <AccessRequired reference={reference} />;
  const [property, paymentRows] = await Promise.all([
    getProperty(),
    db.select().from(payments).where(and(eq(payments.reservationId, row.r.id), eq(payments.status, "success"))).orderBy(desc(payments.createdAt)),
  ]);

  const { r, g, o } = row;
  const banner = typeof query.payment === "string" ? BANNERS[query.payment] : undefined;
  const depositNow = amountDue(r, "deposit");
  const balance = amountDue(r, "balance");
  const canPay = integrations.paystack() && ["awaiting_payment", "confirmed"].includes(r.status) && r.totalAmount !== null;
  const whatsapp = whatsappLink(property.whatsapp, `${stayEnquiryMessage({ checkIn: r.checkIn, checkOut: r.checkOut, guests: r.adults + r.children })} Reference ${r.reference}.`);
  const headline = HEADLINES[r.status]?.(g.firstName) ?? STATUS_LABELS[r.status] ?? r.status;

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="eyebrow text-ochre-deep">Reservation {r.reference}</p>
        <h1 className="mt-4 font-display text-headline">{headline}</h1>
        {banner && <p role="status" className={`mt-6 p-4 text-sm ${banner.tone}`}>{banner.text}</p>}
        {EXPLANATIONS[r.status] && <p className="mt-6 max-w-xl text-graphite">{EXPLANATIONS[r.status]}</p>}

        <dl className="mt-10 grid gap-px overflow-hidden bg-ink/10 ring-1 ring-ink/10 sm:grid-cols-2">
          {[
            ["Status", STATUS_LABELS[r.status] ?? r.status],
            ["Accommodation", o.name],
            ["Arrive", `${formatStayDate(r.checkIn)} · from ${property.checkInTime}`],
            ["Depart", `${formatStayDate(r.checkOut)} · by ${property.checkOutTime}`],
            ["Guests", `${r.adults + r.children} · ${r.roomsAllocated} bedroom${r.roomsAllocated === 1 ? "" : "s"} prepared`],
            ["Lead guest", `${g.firstName} ${g.lastName}`],
          ].map(([k, v]) => (
            <div key={k} className="bg-paper p-5">
              <dt className="eyebrow text-muted">{k}</dt>
              <dd className="mt-2">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 flex flex-wrap gap-3">
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center px-6 text-[0.7rem] font-semibold uppercase tracking-[0.22em] ring-1 ring-ink/20 hover:bg-sand">
              Message us on WhatsApp
            </a>
          )}
          <Link href="/legal/cancellation" className="inline-flex h-12 items-center px-6 text-[0.7rem] font-semibold uppercase tracking-[0.22em] ring-1 ring-ink/20 hover:bg-sand">
            Cancellation policy
          </Link>
        </div>
      </div>

      <aside className="lg:col-span-5">
        <div className=" bg-paper p-6 ring-1 ring-ink/10 md:p-8">
          <h2 className="font-display text-2xl">Price</h2>
          <div className="mt-4">
            <PriceSummary snapshot={r.pricing} nights={r.nights} />
          </div>
          {r.totalAmount !== null && (
            <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-graphite">Paid</dt><dd>{formatMoney(r.amountPaid, r.currency)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Outstanding</dt><dd>{formatMoney(Math.max(0, r.totalAmount - r.amountPaid), r.currency)}</dd></div>
            </dl>
          )}
          {paymentRows.length > 0 && (
            <ul className="mt-4 space-y-1 text-xs text-muted">
              {paymentRows.map((p) => (
                <li key={p.id}>
                  {formatMoney(p.amount, p.currency)} · {p.kind} · ref {p.reference}
                </li>
              ))}
            </ul>
          )}
          {canPay && r.status === "awaiting_payment" && depositNow > 0 && (
            <PayButton reference={r.reference} kind={depositNow === balance ? "full" : "deposit"} label={`Pay ${formatMoney(depositNow, r.currency)} securely`} />
          )}
          {canPay && r.status === "confirmed" && balance > 0 && <PayButton reference={r.reference} kind="balance" label={`Pay balance ${formatMoney(balance, r.currency)}`} />}
          {canPay && <p className="mt-3 text-xs text-muted">Secure checkout by Paystack. We never see or store card or mobile-money details.</p>}
        </div>
      </aside>
    </div>
  );
}

export default function BookingPage(props: PageProps<"/booking/[reference]">) {
  return (
    <section className="container-x pb-28 pt-36 md:pt-44">
      <Suspense fallback={<p className="py-20 text-muted">Loading your booking…</p>}>
        <BookingDetails {...props} />
      </Suspense>
    </section>
  );
}

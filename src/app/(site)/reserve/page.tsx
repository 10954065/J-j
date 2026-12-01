import type { Metadata } from "next";
import { Suspense } from "react";
import { integrations } from "@/env";
import { BookingFlow } from "@/components/booking/BookingFlow";
import { PageIntro } from "@/components/site/Section";
import { getOptions, getProperty } from "@/lib/site";

export const metadata: Metadata = {
  title: "Reserve your stay",
  description: "Check live availability and reserve Jay Jordans Apartments in Aburi directly with our team.",
  alternates: { canonical: "/reserve" },
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;

async function ReserveContent({ searchParams }: { searchParams: PageProps<"/reserve">["searchParams"] }) {
  const [params, options, property] = await Promise.all([searchParams, getOptions(), getProperty()]);
  const pick = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  const date = (key: string) => {
    const v = pick(key);
    return v && ISO.test(v) ? v : undefined;
  };
  const count = (key: string) => {
    const n = Number(pick(key));
    return Number.isInteger(n) && n >= 0 && n <= 50 ? n : undefined;
  };

  if (options.length === 0) {
    return <p className="text-graphite">Online reservations are being prepared. Please contact us to reserve.</p>;
  }

  return (
    <BookingFlow
      options={options.map((o) => ({ slug: o.slug, name: o.name, maxGuests: o.maxGuests, summary: o.summary }))}
      initial={{ optionSlug: pick("option"), checkIn: date("checkIn"), checkOut: date("checkOut"), adults: count("adults"), children: count("children") }}
      paymentMode={property.paymentMode}
      depositPercent={property.depositPercent}
      onlinePayment={integrations.paystack()}
      whatsappNumber={property.whatsapp}
    />
  );
}

export default function ReservePage({ searchParams }: PageProps<"/reserve">) {
  return (
    <>
      <PageIntro eyebrow="Reservations" title="Reserve your stay." body="Live availability for Jay Jordans, priced transparently. Your reservation is handled by our own team from start to finish." />
      <section className="container-x pb-28">
        <Suspense fallback={<p className="py-20 text-center text-muted">Loading reservations…</p>}>
          <ReserveContent searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}

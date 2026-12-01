import type { Metadata } from "next";
import { Suspense } from "react";
import { LookupForm } from "./LookupForm";

export const metadata: Metadata = { title: "Find your booking", robots: { index: false } };

async function Form({ searchParams }: PageProps<"/booking/lookup">) {
  const params = await searchParams;
  const ref = typeof params.ref === "string" && /^JJ-[A-Z0-9]{6}$/.test(params.ref) ? params.ref : "";
  return <LookupForm initialReference={ref} />;
}

export default function LookupPage(props: PageProps<"/booking/lookup">) {
  return (
    <section className="container-x max-w-2xl pb-28 pt-36 md:pt-44">
      <p className="eyebrow text-ochre-deep">Reservations</p>
      <h1 className="mt-4 font-display text-headline">Find your booking</h1>
      <p className="mt-5 text-graphite">Enter your reservation reference (it starts with JJ-) and the email address you booked with.</p>
      <Suspense>
        <Form {...props} />
      </Suspense>
    </section>
  );
}

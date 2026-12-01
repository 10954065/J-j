import type { Metadata } from "next";
import { ArrowLink, PageIntro } from "@/components/site/Section";
import { getFaqs } from "@/lib/site";

export const metadata: Metadata = {
  title: "Questions",
  description: "Check-in times, how bedrooms are allocated, house rules, parking, security and more at Jay Jordans Apartments, Aburi.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  const faqs = await getFaqs();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageIntro eyebrow="Good to know" title="Questions, answered." />
      <section className="container-x grid gap-12 pb-28 md:grid-cols-12">
        <div className="divide-y divide-ink/10 border-y border-ink/10 md:col-span-8">
          {faqs.map((faq) => (
            <details key={faq.id} className="group py-6">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 font-display text-2xl [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span aria-hidden className="mt-1 text-xl transition-transform duration-300 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-4 max-w-2xl leading-relaxed text-graphite">{faq.answer}</p>
            </details>
          ))}
        </div>
        <aside className="md:col-span-3 md:col-start-10">
          <p className="text-graphite">Something else on your mind?</p>
          <div className="mt-4">
            <ArrowLink href="/contact">Ask our team</ArrowLink>
          </div>
        </aside>
      </section>
    </>
  );
}

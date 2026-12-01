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
      <section className="container-x grid gap-14 py-16 md:grid-cols-12 md:py-24">
        <div className="divide-y divide-ink/10 border-b border-ink/10 md:col-span-8">
          {faqs.map((faq, i) => (
            <details key={faq.id} className="group py-7">
              <summary className="grid cursor-pointer list-none grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 [&::-webkit-details-marker]:hidden">
                <span aria-hidden className="numeral text-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-display text-[clamp(1.5rem,1.25rem+0.8vw,2rem)] leading-snug">{faq.question}</span>
                <span aria-hidden className="relative block h-3.5 w-3.5 self-center">
                  <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
                  <span className="absolute inset-y-0 left-1/2 w-px bg-current transition-transform duration-300 group-open:scale-y-0" />
                </span>
              </summary>
              <p className="mt-5 max-w-2xl pl-14 leading-[1.8] text-graphite">{faq.answer}</p>
            </details>
          ))}
        </div>
        <aside className="md:col-span-3 md:col-start-10">
          <p className="font-display text-2xl italic leading-snug text-graphite">Something else on your mind?</p>
          <div className="mt-6">
            <ArrowLink href="/contact">Ask our team</ArrowLink>
          </div>
        </aside>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { PageIntro } from "@/components/site/Section";
import { safeExternalUrl, stayEnquiryMessage, telLink, whatsappLink } from "@/lib/contact";
import { block, getContent, getProperty } from "@/lib/site";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the Jay Jordans Apartments team in Aburi about reservations, group stays and extended visits.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [property, content] = await Promise.all([getProperty(), getContent()]);
  const intro = block(content, "contact.intro");
  const whatsapp = whatsappLink(property.whatsapp, stayEnquiryMessage());
  const tel = telLink(property.phone);
  const instagram = safeExternalUrl(property.instagramUrl);
  const channels = [
    whatsapp && { label: "WhatsApp", value: property.whatsapp, href: whatsapp, external: true },
    tel && { label: "Phone", value: property.phone, href: tel, external: false },
    property.email && { label: "Email", value: property.email, href: `mailto:${property.email}`, external: false },
    instagram && { label: "Instagram", value: "@jayjordansapt", href: instagram, external: true },
  ].filter(Boolean) as { label: string; value: string; href: string; external: boolean }[];

  return (
    <>
      <PageIntro eyebrow="Contact" title={intro.title ?? "Speak with our team"} body={intro.body} />
      <section className="container-x grid gap-16 pb-28 md:grid-cols-12">
        <div className="md:col-span-7">
          <ContactForm />
        </div>
        <aside className="md:col-span-4 md:col-start-9">
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {channels.map((c) => (
              <li key={c.label} className="py-5">
                <p className="eyebrow text-muted">{c.label}</p>
                <a href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="mt-2 block font-display text-2xl hover:text-ochre-deep">
                  {c.value}
                </a>
              </li>
            ))}
            <li className="py-5">
              <p className="eyebrow text-muted">Location</p>
              <p className="mt-2 font-display text-2xl">
                {property.locality}, {property.region}
              </p>
            </li>
          </ul>
        </aside>
      </section>
    </>
  );
}

import type { Metadata } from "next";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowLink, Eyebrow, PageIntro, SectionHeading } from "@/components/site/Section";
import { stayEnquiryMessage, whatsappLink } from "@/lib/contact";
import { pickMedia } from "@/lib/media";
import { block, getContent, getGallery, getProperty } from "@/lib/site";

export const metadata: Metadata = {
  title: "Location — Aburi, Eastern Region",
  description: "Jay Jordans Apartments is in the hills of Aburi, Eastern Region, Ghana. Directions are shared with every confirmed guest.",
  alternates: { canonical: "/location" },
};

export default async function LocationPage() {
  const [content, gallery, property] = await Promise.all([getContent(), getGallery(), getProperty()]);
  const intro = block(content, "location.intro");
  const nearby = block(content, "location.nearby");
  const exteriors = pickMedia(gallery.media, "exterior", 3);
  const hero = exteriors[2] ?? exteriors[0];
  // Map is driven by the admin-configured query (or verified coordinates once supplied).
  const mapQuery = property.latitude && property.longitude ? `${property.latitude},${property.longitude}` : property.mapQuery;
  const whatsapp = whatsappLink(property.whatsapp, stayEnquiryMessage());

  return (
    <>
      <PageIntro eyebrow={`${property.locality} · ${property.region}`} title={intro.title ?? "Finding us in Aburi"} body={intro.body} image={hero} />

      <section className="container-x grid gap-16 py-24 md:grid-cols-12 md:py-36">
        <div className="md:col-span-5">
          <SectionHeading numeral="I" eyebrow="Getting here" title="Directions with your confirmation." size="title" />
          <Reveal delay={0.1}>
            <p className="mt-7 leading-[1.8] text-graphite">{property.directions}</p>
            {property.addressLine && (
              <p className="mt-5 font-display text-2xl">
                {property.addressLine}, {property.locality}
              </p>
            )}
          </Reveal>
          <Reveal delay={0.15}>
            <dl className="mt-10 border-t border-ink/15 text-sm">
              {[
                ["Check-in", `From ${property.checkInTime}`],
                ["Check-out", `By ${property.checkOutTime}`],
                ["On arrival", "Staff on site 24 hours"],
                ["Parking", "Free, within the compound"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-4">
                  <dt className="eyebrow text-muted">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
            {whatsapp && (
              <div className="mt-10">
                <ArrowLink href={whatsapp}>Ask us for directions on WhatsApp</ArrowLink>
              </div>
            )}
          </Reveal>
        </div>
        <figure className="md:col-span-6 md:col-start-7">
          <div className="relative aspect-[4/5] overflow-hidden bg-sand ring-1 ring-ink/10">
            <iframe
              title={`Map of ${property.locality}, ${property.region}`}
              src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=13&output=embed`}
              className="absolute inset-0 h-full w-full grayscale-[0.6]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <figcaption className="mt-4 text-[0.7rem] uppercase tracking-[0.2em] text-muted">
            The {property.locality} area · exact address shared with confirmed guests
          </figcaption>
        </figure>
      </section>

      {nearby.body && (
        <section className="bg-sand py-24 md:py-32">
          <div className="container-x grid gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <Eyebrow numeral="II">{nearby.title ?? "Nearby"}</Eyebrow>
            </div>
            <Reveal className="md:col-span-7 md:col-start-6">
              <p className="whitespace-pre-line font-display text-[clamp(1.5rem,1.2rem+0.9vw,2rem)] leading-snug">{nearby.body}</p>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}

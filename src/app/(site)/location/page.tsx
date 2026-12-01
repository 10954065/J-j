import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowLink, SectionHeading } from "@/components/site/Section";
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
      <section className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-ink text-ivory">
        {hero && <Image src={hero.url} alt={hero.alt} fill preload sizes="100vw" className="-z-10 object-cover" />}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink/90 via-ink/25 to-ink/40" />
        <div className="container-x pb-16 pt-40">
          <SectionHeading as="h1" tone="dark" eyebrow={`${property.locality} · ${property.region}`} title={intro.title ?? "Finding us in Aburi"} body={intro.body} />
        </div>
      </section>

      <section className="container-x grid gap-12 py-24 md:grid-cols-12">
        <div className="md:col-span-5">
          <SectionHeading eyebrow="Getting here" title="Directions with your confirmation." />
          <Reveal delay={0.1}>
            <p className="mt-6 leading-relaxed text-graphite">{property.directions}</p>
            {property.addressLine && (
              <p className="mt-4 font-medium">
                {property.addressLine}, {property.locality}
              </p>
            )}
            <p className="mt-6 text-sm text-muted">
              Check-in from {property.checkInTime}, check-out by {property.checkOutTime}. Staff are on site 24 hours to welcome you, and parking is free within the compound.
            </p>
            {whatsapp && (
              <div className="mt-8">
                <ArrowLink href={whatsapp}>Ask us for directions on WhatsApp</ArrowLink>
              </div>
            )}
          </Reveal>
          {nearby.body && (
            <Reveal delay={0.15} className="mt-12">
              <h3 className="eyebrow text-ochre-deep">{nearby.title ?? "Nearby"}</h3>
              <p className="mt-3 whitespace-pre-line leading-relaxed text-graphite">{nearby.body}</p>
            </Reveal>
          )}
        </div>
        <div className="md:col-span-7">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-sand ring-1 ring-ink/10">
            <iframe
              title={`Map of ${property.locality}, ${property.region}`}
              src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=13&output=embed`}
              className="absolute inset-0 h-full w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <p className="mt-3 text-xs text-muted">The map shows the {property.locality} area. The exact address is shared with confirmed guests.</p>
        </div>
      </section>
    </>
  );
}

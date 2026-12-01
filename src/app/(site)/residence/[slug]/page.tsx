import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/motion/Reveal";
import { RevealImage } from "@/components/motion/RevealImage";
import { Gallery } from "@/components/site/Gallery";
import { SectionHeading } from "@/components/site/Section";
import { StayPlanner } from "@/components/site/StayPlanner";
import { formatMoney } from "@/lib/booking/money";
import { getAmenities, getOption, getOptions, getProperty } from "@/lib/site";

export async function generateStaticParams() {
  const options = await getOptions();
  return options.map((o) => ({ slug: o.slug }));
}

export async function generateMetadata({ params }: PageProps<"/residence/[slug]">): Promise<Metadata> {
  const option = await getOption((await params).slug);
  if (!option) return {};
  return {
    title: option.name,
    description: option.summary,
    alternates: { canonical: `/residence/${option.slug}` },
    openGraph: option.cover ? { images: [{ url: option.cover.url, alt: option.cover.alt }] } : undefined,
  };
}

export default async function OptionPage({ params }: PageProps<"/residence/[slug]">) {
  const { slug } = await params;
  const [option, property, amenities] = await Promise.all([getOption(slug), getProperty(), getAmenities()]);
  if (!option) notFound();

  const maxRooms = Math.min(option.units.length, Math.ceil(option.maxGuests / option.guestsPerRoom));
  const categories = [...new Set(amenities.map((a) => a.category))];
  const galleryMedia = option.media.filter((m) => m.kind === "image");

  return (
    <>
      <section className="container-x grid gap-10 pb-16 pt-36 md:grid-cols-12 md:pt-44">
        <div className="md:col-span-6">
          <SectionHeading as="h1" eyebrow={`Up to ${option.maxGuests} guests · ${property.locality}`} title={option.name} body={option.headline ?? undefined} />
          <Reveal delay={0.1}>
            <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-graphite">{option.summary}</p>
          </Reveal>
        </div>
        {option.cover && (
          <div className="md:col-span-6">
            <RevealImage src={option.cover.url} alt={option.cover.alt} sizes="(min-width: 768px) 50vw, 100vw" preload className="aspect-[4/3]" />
          </div>
        )}
      </section>

      <section className="container-x grid gap-14 py-16 md:grid-cols-12">
        <div className="space-y-6 md:col-span-7">
          {option.description.split(/\n{2,}/).map((para) => (
            <Reveal key={para.slice(0, 24)}>
              <p className="text-[1.0625rem] leading-relaxed text-graphite">{para}</p>
            </Reveal>
          ))}
        </div>
        <aside className="md:col-span-4 md:col-start-9">
          <dl className="divide-y divide-ink/10 border-y border-ink/10 text-sm">
            {[
              ["Guests", `Up to ${option.maxGuests}`],
              ["Bedrooms opened", `1 per ${option.guestsPerRoom} guests · up to ${maxRooms}`],
              ["Minimum stay", `${option.minNights} night${option.minNights === 1 ? "" : "s"}`],
              ["Check-in / out", `From ${property.checkInTime} · by ${property.checkOutTime}`],
              ["Rate", option.fromRate ? `From ${formatMoney(option.fromRate, property.currency)} per night` : "Confirmed on request"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 py-3.5">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
          <Link href={`/reserve?option=${option.slug}`} className="mt-6 flex h-13 items-center justify-center rounded-full bg-ink text-sm font-semibold text-ivory transition hover:bg-forest">
            Check availability
          </Link>
        </aside>
      </section>

      <section className="bg-sand py-24">
        <div className="container-x">
          <SectionHeading eyebrow="Bedrooms" title="Every room en-suite." body="Rooms are allocated by party size and prepared before you arrive." />
          <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-ink/10 ring-1 ring-ink/10 sm:grid-cols-2 lg:grid-cols-3">
            {option.units.map((unit, i) => (
              <Reveal as="li" key={unit.id} delay={(i % 3) * 0.06} className="bg-paper p-6">
                <p className="eyebrow text-muted">{unit.floor}</p>
                <p className="mt-3 font-display text-2xl">{unit.name}</p>
                <p className="mt-3 text-sm text-graphite">{unit.bedSummary}</p>
                {unit.bathroomSummary && <p className="mt-1 text-sm text-graphite">{unit.bathroomSummary}</p>}
                {unit.description && <p className="mt-3 text-sm text-muted">{unit.description}</p>}
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {galleryMedia.length > 0 && (
        <section className="container-x py-24">
          <SectionHeading eyebrow="Gallery" title="Inside the residence." />
          <div className="mt-12">
            <Gallery categories={[]} media={galleryMedia} />
          </div>
        </section>
      )}

      <section className="container-x grid gap-12 pb-24 md:grid-cols-12">
        <div className="md:col-span-4">
          <SectionHeading eyebrow="Amenities" title="Included in every stay." />
        </div>
        <div className="grid gap-10 sm:grid-cols-2 md:col-span-8">
          {categories.map((category) => (
            <div key={category}>
              <h3 className="eyebrow text-ochre-deep">{category}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-graphite">
                {amenities.filter((a) => a.category === category).map((a) => (
                  <li key={a.id}>
                    {a.name}
                    {a.detail && <span className="text-muted"> — {a.detail}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x pb-28">
        <div className="rounded-2xl bg-forest px-6 py-12 text-ivory md:px-12">
          <h2 className="font-display text-title">Check your dates</h2>
          <p className="mt-3 max-w-xl text-ivory/75">
            Parties and events are not permitted, and overnight guests must match your booking. See our{" "}
            <Link href="/legal/cancellation" className="underline underline-offset-4">cancellation policy</Link> and{" "}
            <Link href="/faq" className="underline underline-offset-4">frequently asked questions</Link>.
          </p>
          <div className="mt-8">
            <StayPlanner maxGuests={option.maxGuests} />
          </div>
        </div>
      </section>
    </>
  );
}

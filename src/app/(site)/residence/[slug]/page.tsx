import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MaskedLines, Reveal } from "@/components/motion/Reveal";
import { Gallery } from "@/components/site/Gallery";
import { Eyebrow, SectionHeading } from "@/components/site/Section";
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

const pad = (n: number) => String(n).padStart(2, "0");

export default async function OptionPage({ params }: PageProps<"/residence/[slug]">) {
  const { slug } = await params;
  const [option, property, amenities] = await Promise.all([getOption(slug), getProperty(), getAmenities()]);
  if (!option) notFound();

  const maxRooms = Math.min(option.units.length, Math.ceil(option.maxGuests / option.guestsPerRoom));
  const categories = [...new Set(amenities.map((a) => a.category))];
  const galleryMedia = option.media.filter((m) => m.kind === "image");
  const [lede, ...paragraphs] = option.description.split(/\n{2,}/);
  const facts = [
    ["Guests", `Up to ${option.maxGuests}`],
    ["Bedrooms opened", `1 per ${option.guestsPerRoom} guests · up to ${maxRooms}`],
    ["Minimum stay", `${option.minNights} night${option.minNights === 1 ? "" : "s"}`],
    ["Check-in / out", `From ${property.checkInTime} · by ${property.checkOutTime}`],
    ["Rate", option.fromRate ? `From ${formatMoney(option.fromRate, property.currency)} per night` : "Confirmed on request"],
  ];

  return (
    <>
      {/* Masthead */}
      <section className="container-x pt-36 md:pt-48">
        <div className="grid gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <Eyebrow>{`Up to ${option.maxGuests} guests · ${property.locality}`}</Eyebrow>
            <h1 className="mt-6 font-display text-display">
              <MaskedLines lines={[option.name]} />
            </h1>
          </div>
          {option.headline && (
            <Reveal delay={0.2} className="md:col-span-4">
              <p className="max-w-md font-display text-2xl italic leading-snug text-graphite">{option.headline}</p>
            </Reveal>
          )}
        </div>
        {option.cover && (
          <div className="relative mt-12 aspect-[4/3] overflow-hidden bg-stone md:mt-16 md:aspect-[21/9]">
            <div className="jj-settle absolute inset-0">
              <Image src={option.cover.url} alt={option.cover.alt} fill preload sizes="(min-width: 1472px) 1360px, 92vw" className="object-cover" />
            </div>
          </div>
        )}
      </section>

      {/* I. The residence */}
      <section className="container-x grid gap-16 py-24 md:grid-cols-12 md:py-36">
        <div className="md:col-span-7">
          <Eyebrow numeral="I">The residence</Eyebrow>
          {lede && (
            <Reveal>
              <p className="mt-8 font-display text-[clamp(1.6rem,1.3rem+1vw,2.2rem)] leading-snug">{lede}</p>
            </Reveal>
          )}
          <div className="mt-8 space-y-6">
            {paragraphs.map((para) => (
              <Reveal key={para.slice(0, 24)}>
                <p className="max-w-2xl text-[1.0625rem] leading-[1.8] text-graphite">{para}</p>
              </Reveal>
            ))}
          </div>
        </div>
        <aside className="md:col-span-4 md:col-start-9 md:pt-14">
          <dl className="border-t border-ink/15 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-4">
                <dt className="eyebrow text-muted">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
          <Link href={`/reserve?option=${option.slug}`} className="btn btn-ink mt-8 w-full">
            Check availability
          </Link>
        </aside>
      </section>

      {/* II. Bedrooms — an editorial index of rooms */}
      <section className="bg-sand py-24 md:py-36">
        <div className="container-x">
          <SectionHeading numeral="II" eyebrow="Bedrooms" title="Every room en-suite." body="Rooms are allocated by party size and prepared before you arrive." />
          <ol className="mt-16 border-t border-ink/15">
            {option.units.map((unit, i) => (
              <Reveal as="li" key={unit.id} delay={Math.min(i, 4) * 0.05} className="grid gap-2 border-b border-ink/15 py-7 md:grid-cols-12 md:items-baseline md:gap-8">
                <span className="numeral text-muted md:col-span-1">{pad(i + 1)}</span>
                <p className="font-display text-3xl md:col-span-4">{unit.name}</p>
                <p className="eyebrow text-muted md:col-span-2">{unit.floor}</p>
                <div className="text-sm leading-relaxed text-graphite md:col-span-5">
                  <p>{unit.bedSummary}</p>
                  {unit.bathroomSummary && <p>{unit.bathroomSummary}</p>}
                  {unit.description && <p className="text-muted">{unit.description}</p>}
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* III. Gallery */}
      {galleryMedia.length > 0 && (
        <section className="container-x py-24 md:py-36">
          <SectionHeading numeral="III" eyebrow="Gallery" title="Inside the residence." />
          <div className="mt-14">
            <Gallery categories={[]} media={galleryMedia} />
          </div>
        </section>
      )}

      {/* IV. Amenities */}
      <section className="container-x grid gap-14 border-t border-ink/10 py-24 md:grid-cols-12 md:py-36">
        <div className="md:col-span-4">
          <SectionHeading numeral="IV" eyebrow="Amenities" title="Included in every stay." size="title" />
        </div>
        <div className="grid gap-12 sm:grid-cols-2 md:col-span-7 md:col-start-6">
          {categories.map((category) => (
            <div key={category}>
              <h3 className="eyebrow text-ochre-deep">{category}</h3>
              <ul className="mt-5 border-t border-ink/10 text-sm text-graphite">
                {amenities
                  .filter((a) => a.category === category)
                  .map((a) => (
                    <li key={a.id} className="border-b border-ink/10 py-3">
                      {a.name}
                      {a.detail && <span className="text-muted"> — {a.detail}</span>}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Closing: check dates */}
      <section className="bg-sand py-24 md:py-32">
        <div className="container-x">
          <div className="grid gap-10 md:grid-cols-12 md:items-end">
            <div className="md:col-span-6">
              <Eyebrow>Reservations</Eyebrow>
              <h2 className="mt-6 font-display text-headline">Check your dates.</h2>
            </div>
            <p className="max-w-md text-[1.0625rem] leading-[1.8] text-graphite md:col-span-5 md:col-start-8">
              Parties and events are not permitted, and overnight guests must match your booking. See our{" "}
              <Link href="/legal/cancellation" className="underline underline-offset-4 hover:text-ink">
                cancellation policy
              </Link>{" "}
              and{" "}
              <Link href="/faq" className="underline underline-offset-4 hover:text-ink">
                frequently asked questions
              </Link>
              .
            </p>
          </div>
          <div className="mt-12">
            <StayPlanner maxGuests={option.maxGuests} tone="light" />
          </div>
        </div>
      </section>
    </>
  );
}

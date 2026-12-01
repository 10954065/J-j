import Image from "next/image";
import { RevealImage } from "@/components/motion/RevealImage";
import { Reveal } from "@/components/motion/Reveal";
import { Hero } from "@/components/site/Hero";
import { HorizontalStrip } from "@/components/site/HorizontalStrip";
import { ArrowLink, SectionHeading } from "@/components/site/Section";
import { StayPlanner } from "@/components/site/StayPlanner";
import { pickMedia } from "@/lib/media";
import { block, getAmenities, getContent, getGallery, getHeroMedia, getOptions, getProperty } from "@/lib/site";
import { formatMoney } from "@/lib/booking/money";
import { LodgingJsonLd } from "@/components/site/LodgingJsonLd";

export default async function HomePage() {
  const [content, hero, gallery, options, amenities, property] = await Promise.all([
    getContent(),
    getHeroMedia(),
    getGallery(),
    getOptions(),
    getAmenities(),
    getProperty(),
  ]);
  const option = options[0];
  const used = new Set<string>();
  const poster = hero.images[0] ?? gallery.media[0];
  used.add(poster.id);
  const architecture = pickMedia(gallery.media, "exterior", 2, used);
  const pool = pickMedia(gallery.media, "pool", 2, used);
  const living = pickMedia(gallery.media, "living", 1, used);
  const strip = [...pickMedia(gallery.media, "bedrooms", 4, used), ...pickMedia(gallery.media, "living", 2, used), ...pickMedia(gallery.media, "kitchens", 1, used)];
  const mosaic = [...pickMedia(gallery.media, "exterior", 2, used), ...pickMedia(gallery.media, "bathrooms", 1, used), ...pickMedia(gallery.media, "pool", 1, used), ...pickMedia(gallery.media, "bedrooms", 1, used)];
  const featuredAmenities = amenities.filter((a) => a.featured);
  const maxRooms = option ? Math.min(option.units.length, Math.ceil(option.maxGuests / option.guestsPerRoom)) : 0;

  const intro = block(content, "home.intro");
  const residence = block(content, "home.residence");
  const experiences = block(content, "home.experiences");
  const location = block(content, "home.location");
  const cta = block(content, "home.cta");

  return (
    <>
      <LodgingJsonLd property={property} image={poster.url} />
      <Hero copy={block(content, "home.hero")} poster={poster} video={hero.video} maxGuests={option?.maxGuests ?? 12} />

      {/* Introduction — asymmetric architectural composition */}
      <section className="container-x grid gap-14 py-24 md:grid-cols-12 md:gap-8 md:py-40">
        <div className="md:col-span-5 md:pt-24">
          <SectionHeading fill eyebrow={intro.eyebrow} title={intro.title ?? ""} body={intro.body} />
          <Reveal delay={0.2} className="mt-10">
            <ArrowLink href="/residence">Inside the residence</ArrowLink>
          </Reveal>
        </div>
        <div className="relative md:col-span-7">
          {architecture[0] && <RevealImage src={architecture[0].url} alt={architecture[0].alt} sizes="(min-width: 768px) 58vw, 100vw" parallax={6} className="aspect-[4/5] md:aspect-[5/6]" />}
          {architecture[1] && (
            <div className="relative -mt-24 ml-auto w-3/5 md:absolute md:-bottom-20 md:-left-28 md:mt-0 md:w-[46%]">
              <RevealImage src={architecture[1].url} alt={architecture[1].alt} sizes="(min-width: 768px) 28vw, 60vw" direction="left" className="aspect-[4/3] ring-[10px] ring-paper" />
            </div>
          )}
        </div>
      </section>

      {/* How a stay works */}
      <section className="relative overflow-hidden bg-forest text-ivory grain">
        <div className="container-x grid gap-16 py-24 md:grid-cols-12 md:py-36">
          <div className="md:col-span-6">
            <SectionHeading tone="dark" eyebrow={residence.eyebrow} title={residence.title ?? ""} body={residence.body} />
            <Reveal delay={0.2} className="mt-10">
              <ArrowLink tone="dark" href={option ? `/residence/${option.slug}` : "/residence"}>
                See rooms & arrangements
              </ArrowLink>
            </Reveal>
          </div>
          {option && (
            <dl className="grid grid-cols-2 gap-px self-end bg-ivory/12 md:col-span-5 md:col-start-8">
              {[
                { term: "Guests", value: `Up to ${option.maxGuests}` },
                { term: "Bedrooms opened", value: `1 per ${option.guestsPerRoom} guests · up to ${maxRooms}` },
                { term: "Check-in", value: `From ${property.checkInTime}` },
                { term: "From", value: option.fromRate ? `${formatMoney(option.fromRate, property.currency)} / night` : "Rates on request" },
              ].map((fact, i) => (
                <div key={fact.term} className="bg-forest p-6 md:p-8">
                  <dt className="eyebrow text-ivory/60">{fact.term}</dt>
                  <dd className="mt-3 font-display text-2xl md:text-3xl">
                    <Reveal delay={i * 0.08} y={14}>
                      {fact.value}
                    </Reveal>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      {/* Signature experiences */}
      <section className="py-24 md:py-40">
        <div className="container-x">
          <SectionHeading eyebrow={experiences.eyebrow} title={experiences.title ?? ""} body={experiences.body} className="max-w-3xl" />
        </div>
        <div className="container-x mt-16 grid gap-6 md:mt-24 md:grid-cols-12 md:gap-8">
          {pool[0] && (
            <figure className="md:col-span-8">
              <RevealImage src={pool[0].url} alt={pool[0].alt} sizes="(min-width: 768px) 66vw, 100vw" parallax={5} className="aspect-[16/10]" />
              <figcaption className="mt-4 flex items-baseline justify-between gap-4 text-sm text-muted">
                <span className="font-display text-2xl text-ink">The pool & Jacuzzi</span>
                <span>Overlooking Aburi&apos;s greenery</span>
              </figcaption>
            </figure>
          )}
          <div className="flex flex-col gap-6 md:col-span-4 md:gap-8 md:pt-40">
            {pool[1] && (
              <figure>
                <RevealImage src={pool[1].url} alt={pool[1].alt} sizes="(min-width: 768px) 33vw, 100vw" direction="right" className="aspect-[4/5]" />
                <figcaption className="mt-4 font-display text-2xl">Poolside pavilion</figcaption>
              </figure>
            )}
            {living[0] && (
              <figure>
                <RevealImage src={living[0].url} alt={living[0].alt} sizes="(min-width: 768px) 33vw, 100vw" className="aspect-[4/3]" />
                <figcaption className="mt-4 font-display text-2xl">The living room</figcaption>
              </figure>
            )}
          </div>
        </div>
        {featuredAmenities.length > 0 && (
          <div className="container-x mt-20 md:mt-28">
            <ul className="grid gap-px border-y border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
              {featuredAmenities.slice(0, 8).map((a, i) => (
                <Reveal as="li" key={a.id} delay={(i % 4) * 0.06} className="bg-paper py-7 pr-6 sm:px-6">
                  <p className="font-display text-xl">{a.name}</p>
                  {a.detail && <p className="mt-1.5 text-sm text-muted">{a.detail}</p>}
                </Reveal>
              ))}
            </ul>
            <Reveal className="mt-10">
              <ArrowLink href="/experiences">All experiences & amenities</ArrowLink>
            </Reveal>
          </div>
        )}
      </section>

      {strip.length > 2 && (
        <HorizontalStrip
          media={strip}
          heading={<SectionHeading tone="dark" eyebrow="Bedrooms & interiors" title="Marble floors, en-suite rooms, quiet hours." />}
        />
      )}

      {/* Aburi */}
      <section className="container-x grid items-center gap-12 py-24 md:grid-cols-12 md:py-40">
        <div className="order-2 md:order-1 md:col-span-5">
          <SectionHeading eyebrow={location.eyebrow} title={location.title ?? ""} body={location.body} />
          <Reveal delay={0.2} className="mt-10">
            <ArrowLink href="/location">Getting here</ArrowLink>
          </Reveal>
        </div>
        {mosaic[0] && (
          <div className="order-1 md:order-2 md:col-span-6 md:col-start-7">
            <RevealImage src={mosaic[0].url} alt={mosaic[0].alt} sizes="(min-width: 768px) 50vw, 100vw" parallax={7} direction="right" className="aspect-[4/5]" />
          </div>
        )}
      </section>

      {/* Gallery preview */}
      {mosaic.length >= 4 && (
        <section className="bg-sand py-24 md:py-36">
          <div className="container-x flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading eyebrow="Gallery" title="A closer look." />
            <ArrowLink href="/gallery">View the full gallery</ArrowLink>
          </div>
          <div className="container-x mt-14 grid auto-rows-[38vw] grid-cols-2 gap-3 md:auto-rows-[18vw] md:grid-cols-6 md:gap-4">
            {mosaic.slice(1).map((m, i) => (
              <Reveal
                key={m.id}
                delay={i * 0.08}
                className={`relative overflow-hidden ${["col-span-2 row-span-2 md:col-span-3", "md:col-span-3", "md:col-span-2", "md:col-span-1"][i] ?? ""}`}
              >
                <Image src={m.url} alt={m.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-cinematic)] hover:scale-[1.04]" />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* Reservation CTA */}
      <section className="relative isolate overflow-hidden bg-ink text-ivory">
        {architecture[0] && (
          <Image src={poster.url} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-35" aria-hidden />
        )}
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-ink via-ink/70 to-ink/40" />
        <div className="container-x py-28 md:py-44">
          <SectionHeading tone="dark" title={cta.title ?? "Your stay begins here."} body={cta.body} className="max-w-3xl" />
          <Reveal delay={0.25} className="mt-12 max-w-4xl">
            <StayPlanner maxGuests={option?.maxGuests ?? 12} />
          </Reveal>
        </div>
      </section>
    </>
  );
}

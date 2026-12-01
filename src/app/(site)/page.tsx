import Image from "next/image";
import { RevealImage } from "@/components/motion/RevealImage";
import { Reveal } from "@/components/motion/Reveal";
import { Hero } from "@/components/site/Hero";
import { HorizontalStrip } from "@/components/site/HorizontalStrip";
import { LodgingJsonLd } from "@/components/site/LodgingJsonLd";
import { ReserveInvite } from "@/components/site/ReserveInvite";
import { ArrowLink, SectionHeading } from "@/components/site/Section";
import { formatMoney } from "@/lib/booking/money";
import { pickMedia } from "@/lib/media";
import { block, getAmenities, getContent, getGallery, getHeroMedia, getOptions, getProperty } from "@/lib/site";

const CHAPTERS = [
  { id: "house", numeral: "I", label: "The house" },
  { id: "stay", numeral: "II", label: "Your stay" },
  { id: "days", numeral: "III", label: "Days here" },
  { id: "rooms", numeral: "IV", label: "The rooms" },
  { id: "aburi", numeral: "V", label: "Aburi" },
] as const;

function ChapterIndex() {
  return (
    <nav aria-label="On this page" className="container-x mt-20 md:mt-28">
      <ol className="grid grid-cols-2 border-t border-ink/10 sm:grid-cols-3 md:grid-cols-5">
        {CHAPTERS.map((c) => (
          <li key={c.id} className="border-b border-ink/10">
            <a href={`#${c.id}`} className="group flex items-baseline gap-3 py-6 pr-4 transition-colors hover:text-ochre-deep">
              <span className="numeral text-muted group-hover:text-ochre-deep">{c.numeral}.</span>
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em]">{c.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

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
  // The next unused pool photograph (the pool and pavilion lit at night) sits behind the closing card.
  const inviteImage = pickMedia(gallery.media, "pool", 1, used)[0] ?? poster;
  const featuredAmenities = amenities.filter((a) => a.featured);
  const maxRooms = option ? Math.min(option.units.length, Math.ceil(option.maxGuests / option.guestsPerRoom)) : 0;

  const intro = block(content, "home.intro");
  const residence = block(content, "home.residence");
  const experiences = block(content, "home.experiences");
  const location = block(content, "home.location");
  const cta = block(content, "home.cta");

  const facts = option
    ? [
        { term: "Guests, at most", value: String(option.maxGuests) },
        { term: "En-suite bedrooms", value: `${maxRooms}` },
        { term: "Check-in from", value: property.checkInTime },
        { term: "Per night, from", value:option.fromRate ? formatMoney(option.fromRate, property.currency) : "On request" },
      ]
    : [];

  return (
    <>
      <LodgingJsonLd property={property} image={poster.url} />
      <Hero copy={block(content, "home.hero")} poster={poster} video={hero.video} maxGuests={option?.maxGuests ?? 12} />
      <ChapterIndex />

      {/* I. The house — asymmetric architectural spread */}
      <section id="house" className="container-x grid gap-14 py-24 md:grid-cols-12 md:gap-8 md:py-40">
        <div className="md:col-span-5 md:pt-24">
          <SectionHeading fill numeral="I" eyebrow={intro.eyebrow} title={intro.title ?? ""} body={intro.body} />
          <Reveal delay={0.2} className="mt-12">
            <ArrowLink href="/residence">Inside the residence</ArrowLink>
          </Reveal>
        </div>
        <div className="relative md:col-span-6 md:col-start-7">
          {architecture[0] && <RevealImage src={architecture[0].url} alt={architecture[0].alt} sizes="(min-width: 768px) 50vw, 100vw" parallax={6} className="aspect-[4/5]" />}
          {architecture[1] && (
            <div className="relative -mt-24 ml-auto w-3/5 md:absolute md:-bottom-24 md:-left-32 md:mt-0 md:w-[48%]">
              <RevealImage src={architecture[1].url} alt={architecture[1].alt} sizes="(min-width: 768px) 25vw, 60vw" direction="left" className="aspect-[4/3] ring-[12px] ring-paper" />
            </div>
          )}
        </div>
      </section>

      {/* II. Your stay — how booking works, with the essentials set as large figures */}
      <section id="stay" className="bg-sand">
        <div className="container-x grid gap-16 py-24 md:grid-cols-12 md:py-40">
          <div className="md:col-span-6">
            <SectionHeading numeral="II" eyebrow={residence.eyebrow} title={residence.title ?? ""} body={residence.body} />
            <Reveal delay={0.2} className="mt-12">
              <ArrowLink href={option ? `/residence/${option.slug}` : "/residence"}>Rooms & arrangements</ArrowLink>
            </Reveal>
          </div>
          {facts.length > 0 && (
            <dl className="grid grid-cols-2 self-end border-t border-ink/15 md:col-span-5 md:col-start-8">
              {facts.map((fact, i) => (
                <div key={fact.term} className={`flex flex-col-reverse justify-end gap-3 border-b border-ink/15 py-8 ${i % 2 ? "border-l pl-6" : "pr-6"}`}>
                  <dt className="eyebrow text-muted">{fact.term}</dt>
                  <dd className="font-display text-[clamp(2.4rem,1.8rem+2vw,3.6rem)] leading-none">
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

      {/* III. Days here — the pool and shared spaces, as a magazine spread */}
      <section id="days" className="py-24 md:py-40">
        <div className="container-x grid gap-10 md:grid-cols-12 md:items-end">
          <SectionHeading numeral="III" eyebrow={experiences.eyebrow} title={experiences.title ?? ""} className="md:col-span-7" />
          {experiences.body && (
            <Reveal delay={0.15} className="md:col-span-4 md:col-start-9">
              <p className="text-[1.0625rem] leading-[1.8] text-graphite">{experiences.body}</p>
            </Reveal>
          )}
        </div>
        <div className="container-x mt-16 grid gap-6 md:mt-24 md:grid-cols-12 md:gap-10">
          {pool[0] && (
            <figure className="md:col-span-8">
              <RevealImage src={pool[0].url} alt={pool[0].alt} sizes="(min-width: 768px) 66vw, 100vw" parallax={5} className="aspect-[16/10]" />
              <figcaption className="mt-5 flex items-baseline justify-between gap-4 border-t border-ink/10 pt-4">
                <span className="font-display text-2xl italic">The pool & Jacuzzi</span>
                <span className="text-[0.7rem] uppercase tracking-[0.22em] text-muted">Overlooking Aburi&apos;s greenery</span>
              </figcaption>
            </figure>
          )}
          <div className="flex flex-col gap-10 md:col-span-4 md:pt-48">
            {pool[1] && (
              <figure>
                <RevealImage src={pool[1].url} alt={pool[1].alt} sizes="(min-width: 768px) 33vw, 100vw" direction="right" className="aspect-[4/5]" />
                <figcaption className="mt-4 border-t border-ink/10 pt-3 font-display text-xl italic">Poolside pavilion</figcaption>
              </figure>
            )}
            {living[0] && (
              <figure>
                <RevealImage src={living[0].url} alt={living[0].alt} sizes="(min-width: 768px) 33vw, 100vw" className="aspect-[4/3]" />
                <figcaption className="mt-4 border-t border-ink/10 pt-3 font-display text-xl italic">The living room</figcaption>
              </figure>
            )}
          </div>
        </div>
        {featuredAmenities.length > 0 && (
          <div className="container-x mt-24 md:mt-32">
            <ul className="grid border-t border-ink/10 sm:grid-cols-2 lg:grid-cols-4">
              {featuredAmenities.slice(0, 8).map((a, i) => (
                <Reveal as="li" key={a.id} delay={(i % 4) * 0.06} className="border-b border-ink/10 py-8 pr-6">
                  <p className="font-display text-2xl">{a.name}</p>
                  {a.detail && <p className="mt-2 text-sm leading-relaxed text-muted">{a.detail}</p>}
                </Reveal>
              ))}
            </ul>
            <Reveal className="mt-12">
              <ArrowLink href="/experiences">All experiences & amenities</ArrowLink>
            </Reveal>
          </div>
        )}
      </section>

      {/* IV. The rooms */}
      {strip.length > 2 && (
        <div id="rooms">
          <HorizontalStrip media={strip} heading={<SectionHeading numeral="IV" size="title" eyebrow="The rooms" title="Marble floors, en-suite rooms, quiet hours." />} />
        </div>
      )}

      {/* V. Aburi */}
      <section id="aburi" className="container-x grid items-center gap-14 py-24 md:grid-cols-12 md:py-40">
        <div className="order-2 md:order-1 md:col-span-5">
          <SectionHeading numeral="V" eyebrow={location.eyebrow} title={location.title ?? ""} body={location.body} />
          <Reveal delay={0.2} className="mt-12">
            <ArrowLink href="/location">Getting here</ArrowLink>
          </Reveal>
        </div>
        {mosaic[0] && (
          <figure className="order-1 md:order-2 md:col-span-6 md:col-start-7">
            <RevealImage src={mosaic[0].url} alt={mosaic[0].alt} sizes="(min-width: 768px) 50vw, 100vw" parallax={7} direction="right" className="aspect-[4/5]" />
          </figure>
        )}
      </section>

      {/* Gallery preview */}
      {mosaic.length >= 4 && (
        <section className="border-t border-ink/10 py-24 md:py-36">
          <div className="container-x flex flex-col justify-between gap-8 md:flex-row md:items-end">
            <SectionHeading eyebrow="Gallery" title="A closer look." />
            <ArrowLink href="/gallery">View the full gallery</ArrowLink>
          </div>
          <div className="container-x mt-14 grid auto-rows-[38vw] grid-cols-2 gap-3 md:auto-rows-[17vw] md:grid-cols-6 md:gap-5">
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

      <ReserveInvite image={inviteImage} title={cta.title ?? "Your stay begins here."} body={cta.body} maxGuests={option?.maxGuests ?? 12} whatsappNumber={property.whatsapp} />
    </>
  );
}

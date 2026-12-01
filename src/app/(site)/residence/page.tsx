import type { Metadata } from "next";
import Link from "next/link";
import { RevealImage } from "@/components/motion/RevealImage";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowLink, PageIntro } from "@/components/site/Section";
import { formatMoney } from "@/lib/booking/money";
import { getOptions, getProperty } from "@/lib/site";

export const metadata: Metadata = {
  title: "The Residence — rooms & arrangements",
  description: "En-suite bedrooms on the ground and second floors, opened to match your party, with a shared pool, Jacuzzi, living room and two kitchens.",
  alternates: { canonical: "/residence" },
};

export default async function ResidencePage() {
  const [options, property] = await Promise.all([getOptions(), getProperty()]);
  return (
    <>
      <PageIntro
        eyebrow="Accommodation"
        title="The Residence, arranged around your party."
        body="Jay Jordans is booked by party size. The en-suite bedrooms you need are opened and prepared; the shared spaces belong to your group for the length of your stay."
      />
      {options.map((option, index) => {
        const maxRooms = Math.min(option.units.length, Math.ceil(option.maxGuests / option.guestsPerRoom));
        return (
          <section key={option.id} className="container-x grid gap-10 pb-28 md:grid-cols-12 md:gap-12">
            {option.cover && (
              <div className={`md:col-span-7 ${index % 2 ? "md:order-2" : ""}`}>
                <RevealImage src={option.cover.url} alt={option.cover.alt} sizes="(min-width: 768px) 58vw, 100vw" parallax={5} className="aspect-[4/5] md:aspect-[6/5]" />
              </div>
            )}
            <div className="flex flex-col justify-center md:col-span-5">
              <Reveal>
                <p className="eyebrow text-ochre-deep">Up to {option.maxGuests} guests</p>
                <h2 className="mt-4 font-display text-headline">{option.name}</h2>
                <p className="mt-6 text-[1.0625rem] leading-relaxed text-graphite">{option.summary}</p>
              </Reveal>
              <Reveal delay={0.1}>
                <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-ink/10 ring-1 ring-ink/10">
                  {[
                    ["Bedrooms", `1 per ${option.guestsPerRoom} guests, up to ${maxRooms}`],
                    ["Bathrooms", "En-suite in every room"],
                    ["Check-in", `From ${property.checkInTime}`],
                    ["Rate", option.fromRate ? `From ${formatMoney(option.fromRate, property.currency)} / night` : "On request"],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-paper p-4">
                      <dt className="eyebrow text-muted">{k}</dt>
                      <dd className="mt-2 text-sm">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
              <Reveal delay={0.15} className="mt-10 flex flex-wrap items-center gap-6">
                <Link href={`/reserve?option=${option.slug}`} className="inline-flex h-12 items-center rounded-full bg-ink px-7 text-sm font-semibold text-ivory transition hover:bg-forest">
                  Check availability
                </Link>
                <ArrowLink href={`/residence/${option.slug}`}>Rooms, amenities & policies</ArrowLink>
              </Reveal>
            </div>
          </section>
        );
      })}
    </>
  );
}

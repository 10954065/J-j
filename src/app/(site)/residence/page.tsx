import type { Metadata } from "next";
import Link from "next/link";
import { RevealImage } from "@/components/motion/RevealImage";
import { Reveal } from "@/components/motion/Reveal";
import { ArrowLink, Eyebrow, PageIntro } from "@/components/site/Section";
import { formatMoney } from "@/lib/booking/money";
import { getOptions, getProperty } from "@/lib/site";

export const metadata: Metadata = {
  title: "Rooms & apartments in Aburi — The Residence",
  description:
    "En-suite bedrooms across two floors of a private villa in Aburi, opened to match your party, with a pool, Jacuzzi, living room and two full kitchens shared only by your group.",
  alternates: { canonical: "/residence" },
};

const NUMERALS = ["I", "II", "III", "IV", "V"];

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
        const facts = [
          ["Guests", `Up to ${option.maxGuests}`],
          ["Bedrooms", `1 per ${option.guestsPerRoom} guests, up to ${maxRooms}`],
          ["Bathrooms", "En-suite in every room"],
          ["Check-in", `From ${property.checkInTime}`],
          ["Rate", option.fromRate ? `From ${formatMoney(option.fromRate, property.currency)} / night` : "On request"],
        ];
        return (
          <section key={option.id} className="container-x py-16 md:py-24">
            {option.cover && (
              <RevealImage src={option.cover.url} alt={option.cover.alt} sizes="(min-width: 1472px) 1360px, 92vw" parallax={4} preload={index === 0} className="aspect-[4/3] md:aspect-[21/9]" />
            )}
            <div className="mt-12 grid gap-12 md:mt-16 md:grid-cols-12">
              <div className="md:col-span-6">
                <Reveal>
                  <Eyebrow numeral={NUMERALS[index]}>{`Up to ${option.maxGuests} guests`}</Eyebrow>
                  <h2 className="mt-6 font-display text-headline">{option.name}</h2>
                  <p className="mt-7 max-w-xl text-[1.0625rem] leading-[1.8] text-graphite">{option.summary}</p>
                </Reveal>
                <Reveal delay={0.15} className="mt-10 flex flex-wrap items-center gap-8">
                  <Link href={`/reserve?option=${option.slug}`} className="btn btn-ink">
                    Check availability
                  </Link>
                  <ArrowLink href={`/residence/${option.slug}`}>Rooms, amenities & policies</ArrowLink>
                </Reveal>
              </div>
              <Reveal delay={0.1} className="md:col-span-5 md:col-start-8">
                <dl className="border-t border-ink/15 text-sm">
                  {facts.map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-6 border-b border-ink/15 py-4">
                      <dt className="eyebrow text-muted">{k}</dt>
                      <dd className="text-right font-display text-xl">{v}</dd>
                    </div>
                  ))}
                </dl>
              </Reveal>
            </div>
          </section>
        );
      })}
    </>
  );
}

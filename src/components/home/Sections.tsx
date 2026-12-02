import Image from "next/image";
import Link from "next/link";
import { MaskedLines, Reveal } from "@/components/motion/Reveal";
import { ArrowLink, ArrowUpRight, Eyebrow, SectionHeading, splitAccent } from "@/components/site/Section";
import { StayPlanner } from "@/components/site/StayPlanner";
import type { Activity } from "@/lib/activities";
import type { Media } from "@/lib/site";

/** 01 — the statement: how a stay works, beside the house's own words. */
export function Manifesto({ block, aside, highlights }: { block: Record<string, string>; aside?: string; highlights: string[] }) {
  return (
    <section className="container-x pb-28 pt-24 md:pb-40 md:pt-32">
      <div className="flex items-baseline justify-between gap-6 border-t border-ink/15 pt-7">
        <Eyebrow numeral="01">{block.eyebrow ?? "How a stay works"}</Eyebrow>
        <p className="font-display text-xl italic text-muted">Booked directly</p>
      </div>
      <div className="mt-16 grid gap-12 md:mt-24 md:grid-cols-12">
        <h2 className="font-display text-headline capitalize md:col-span-7">
          <MaskedLines lines={splitAccent(block.title ?? "")} accentFrom={1} />
        </h2>
        <Reveal delay={0.15} className="space-y-6 text-[0.9375rem] leading-[1.9] text-muted md:col-span-4 md:col-start-9 md:pt-4">
          {aside && <p>{aside}</p>}
          {block.body && <p>{block.body}</p>}
        </Reveal>
      </div>
      {highlights.length > 0 && (
        <ul className="mt-20 flex flex-wrap gap-x-10 gap-y-3 md:mt-28">
          {highlights.map((h) => (
            <li key={h} className="eyebrow text-[0.625rem] text-ink">
              {h}.
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type Floor = { image: Media; name: string; features: string; number: string };

function FloorCard({ floor, offset }: { floor: Floor; offset: boolean }) {
  return (
    <Reveal className={offset ? "md:mt-40" : ""}>
      <Link href="/residence/the-residence" className="group block">
        <figure className="relative aspect-[5/4] overflow-hidden bg-stone">
          <Image src={floor.image.url} alt={floor.image.alt} fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-cinematic)] group-hover:scale-[1.04]" />
          <figcaption className="absolute inset-x-0 bottom-0 flex items-center justify-between p-6 text-ivory">
            <span className="eyebrow text-[0.625rem] [text-shadow:0_1px_12px_rgb(0_0_0/0.45)]">{floor.name}</span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink/25 ring-1 ring-ivory/60 backdrop-blur-sm transition-colors group-hover:bg-ivory group-hover:text-ink">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </figcaption>
        </figure>
        <p className="eyebrow mt-7 text-[0.625rem] text-muted">{floor.features}</p>
        <div className="mt-3 flex items-baseline justify-between gap-6">
          <h3 className="font-display text-[clamp(2.6rem,1.8rem+2.4vw,4.4rem)] capitalize leading-none">{floor.name}</h3>
          <span className="text-[0.75rem] text-muted">{floor.number}</span>
        </div>
      </Link>
    </Reveal>
  );
}

/** 03 — the house floor by floor, as two offset photographs. */
export function FloorSpread({ floors, lede }: { floors: Floor[]; lede: string }) {
  return (
    <section className="container-x py-28 md:py-40">
      <div className="grid gap-10 md:grid-cols-12 md:items-end">
        <SectionHeading numeral="03" eyebrow="Inside the house" title="Two floors. One private house." className="md:col-span-8" />
        <Reveal delay={0.15} className="md:col-span-3 md:col-start-10">
          <p className="text-[0.875rem] leading-[1.9] text-muted">{lede}</p>
        </Reveal>
      </div>
      <div className="mt-20 grid gap-16 md:mt-28 md:grid-cols-2 md:gap-12">
        {floors.map((floor, i) => (
          <FloorCard key={floor.name} floor={floor} offset={i % 2 === 1} />
        ))}
      </div>
    </section>
  );
}

/** The pool and pavilion after dark, full-bleed on night blue. */
export function NightPanel({ image }: { image: Media }) {
  return (
    <section data-header-tone="dark" className="relative flex min-h-svh items-end overflow-hidden bg-night text-ivory">
      <Image src={image.url} alt={image.alt} fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-linear-to-t from-night/90 via-night/30 to-night/65" />
      <div className="container-x relative pb-16 pt-40 md:pb-20">
        <p className="eyebrow text-[0.625rem] text-ivory/90">Aburi · After dark</p>
        <h2 className="mt-5 max-w-4xl font-display text-[clamp(3rem,1.3rem+5.6vw,7.4rem)] capitalize leading-[0.96]">
          Evenings here
          <span className="block italic">belong to you.</span>
        </h2>
        <div className="mt-10">
          <ArrowLink href="/reserve" tone="dark">
            Plan your stay
          </ArrowLink>
        </div>
        <p className="eyebrow mt-16 text-[0.625rem] text-ivory/80">The pool and pavilion, lit at night.</p>
      </div>
    </section>
  );
}

type Space = { image: Media; tag: string; where: string; name: string; specs: string };

/** 04 — the spaces you'll live in, as three photograph cards. */
export function StayCards({ spaces }: { spaces: Space[] }) {
  return (
    <section className="container-x py-28 md:py-40">
      <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
        <SectionHeading numeral="04" eyebrow="Make yourselves at home" title="Rest well. Wake slowly." />
        <ArrowLink href="/residence/the-residence">Explore the residence</ArrowLink>
      </div>
      <ul className="mt-16 grid gap-12 md:mt-20 md:grid-cols-3 md:gap-8">
        {spaces.map((space, i) => (
          <Reveal as="li" key={space.name} delay={i * 0.08}>
            <figure className="relative aspect-square overflow-hidden bg-stone">
              <Image src={space.image.url} alt={space.image.alt} fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
              <span className="absolute left-4 top-4 bg-ivory/90 px-2.5 py-1.5 text-[0.5625rem] font-medium uppercase tracking-[0.18em] text-ink">{space.tag}</span>
            </figure>
            <p className="eyebrow mt-6 text-[0.625rem] text-muted">{space.where}</p>
            <h3 className="mt-2 font-display text-[2.6rem] capitalize leading-none">{space.name}</h3>
            <p className="mt-4 text-[0.8125rem] text-muted">{space.specs}</p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

function ActivityList({ title, items, className = "" }: { title: string; items: Activity[]; className?: string }) {
  return (
    <div className={className}>
      <h3 className="eyebrow text-muted">{title}</h3>
      <ol className="mt-6 border-t border-ink/15">
        {items.map((activity, i) => (
          <Reveal as="li" key={activity.name} delay={(i % 3) * 0.05} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-ink/15 py-6">
            <span aria-hidden className="numeral pt-2 text-[0.75rem] text-muted">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div>
              <p className="font-display text-[1.9rem] leading-tight">{activity.name}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{activity.detail}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </div>
  );
}

/** 05 — things to do: what the house offers, and what is close by in Aburi. */
export function ThingsToDo({ atHouse, around, numeral = "05", linkToExperiences = true }: { atHouse: Activity[]; around: Activity[]; numeral?: string; linkToExperiences?: boolean }) {
  return (
    <section className="bg-sand py-28 md:py-40">
      <div className="container-x">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <SectionHeading numeral={numeral} eyebrow="Things to do" title="Ride out. Swim. Stay up late." />
          {linkToExperiences && <ArrowLink href="/experiences">All experiences</ArrowLink>}
        </div>
        <div className="mt-16 grid gap-16 md:mt-20 md:grid-cols-12">
          <ActivityList title="At the house" items={atHouse} className="md:col-span-7" />
          <ActivityList title="Around Aburi" items={around} className="md:col-span-4 md:col-start-9" />
        </div>
      </div>
    </section>
  );
}

/** Closing invitation on deep green: the date search, a way to talk, and the wordmark set large. */
export function ContactPanel({ title, body, maxGuests }: { title: string; body?: string; maxGuests: number }) {
  return (
    <section data-header-tone="dark" className="relative overflow-hidden bg-ink text-ivory">
      <div className="container-x relative z-10 flex flex-col items-center pb-[clamp(9rem,20vw,22rem)] pt-32 text-center md:pt-40">
        <p className="eyebrow text-[0.625rem] text-ivory/90">Book directly with our team</p>
        <h2 className="mt-8 font-display text-[clamp(3.2rem,1.3rem+6.4vw,8.2rem)] capitalize leading-[0.96]">
          <MaskedLines lines={splitAccent(title)} accentFrom={1} accentClass="italic text-sage-light" />
        </h2>
        {body && <p className="mt-8 max-w-lg text-[0.9375rem] leading-[1.9] text-ivory/80">{body}</p>}
        <div className="mt-12 w-full max-w-3xl">
          <StayPlanner maxGuests={maxGuests} />
        </div>
        <Link href="/contact" className="btn-round mt-12 hover:bg-ivory hover:text-ink">
          <span>
            Talk to
            <br />
            our team
          </span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
      <p aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[-0.12em] select-none whitespace-nowrap text-center font-display text-[14vw] uppercase leading-none tracking-normal text-ivory/[0.06]">
        Jay Jordans
      </p>
    </section>
  );
}

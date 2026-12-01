import Image from "next/image";
import type { Media } from "@/lib/site";
import { HeroFilm } from "./HeroFilm";
import { ArrowLink } from "./Section";
import { StayPlanner } from "./StayPlanner";

type Props = {
  copy: Record<string, string>;
  poster: Media;
  video: Media | null;
  maxGuests: number;
};

function splitTitle(title: string): string[] {
  const parts = title.split(/(?<=,)\s+/);
  return parts.length > 1 ? parts : [title];
}

/**
 * Editorial hero: very large serif title on ivory, the house framed below it and the date search
 * resting on the frame's lower edge. Server-rendered; the entrance runs in CSS so nothing waits
 * for JavaScript, and the framed photograph is preloaded.
 */
export function Hero({ copy, poster, video, maxGuests }: Props) {
  const lines = splitTitle(copy.title ?? "Jay Jordans Apartments");

  return (
    <section aria-labelledby="hero-title" className="container-x pt-32 md:pt-44">
      <div className="grid gap-10 md:grid-cols-12 md:items-end">
        <div className="md:col-span-9">
          <p className="jj-fade-up eyebrow text-ochre-deep [animation-delay:0.2s]">{copy.eyebrow}</p>
          <h1 id="hero-title" className="mt-6 font-display text-display">
            {lines.map((line, i) => (
              <span key={line} className="mb-[-0.18em] block overflow-hidden pb-[0.18em]">
                <span className={`jj-rise block ${i === lines.length - 1 ? "italic text-graphite" : ""}`} style={{ animationDelay: `${0.1 + i * 0.12}s` }}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
        </div>
        <div className="jj-lift flex flex-col gap-7 [animation-delay:0.4s] md:col-span-3 md:pb-4">
          <p className="max-w-sm text-[1.0625rem] leading-[1.8] text-graphite">{copy.body}</p>
          <ArrowLink href="/residence">{copy.secondaryCta ?? "Explore the residence"}</ArrowLink>
        </div>
      </div>

      <figure className="relative mt-12 md:mt-16">
        <div className="relative aspect-[4/3] overflow-hidden bg-stone sm:aspect-[16/9] lg:aspect-[21/9]">
          <div className="jj-settle absolute inset-0">
            {/* LCP element: fetched at high priority; phones get a smaller file (fewer pixels to decode). */}
            <Image
              src={poster.url}
              alt={poster.alt}
              fill
              preload
              fetchPriority="high"
              sizes="(min-width: 1472px) 1360px, (min-width: 768px) 92vw, 75vw"
              className="object-cover"
            />
            {video && <HeroFilm video={video} poster={poster.url} />}
          </div>
        </div>
        <div className="jj-lift relative z-10 mx-auto -mt-16 w-[calc(100%-1.5rem)] shadow-[0_24px_60px_-28px_rgb(28_26_23/0.45)] [animation-delay:0.6s] md:-mt-11 md:w-[min(62rem,88%)]">
          <StayPlanner maxGuests={maxGuests} tone="light" />
        </div>
        <figcaption className="mt-6 flex justify-between gap-6 text-[0.7rem] uppercase tracking-[0.22em] text-muted">
          <span>The house at night</span>
          <span>Aburi, Eastern Region</span>
        </figcaption>
      </figure>
    </section>
  );
}

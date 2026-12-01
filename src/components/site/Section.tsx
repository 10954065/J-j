import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { MaskedLines, Reveal } from "@/components/motion/Reveal";
import { ScrollFill } from "@/components/motion/ScrollFill";

/** Eyebrow line, optionally led by a roman chapter numeral: "II. — THE POOL". */
export function Eyebrow({ numeral, children, tone = "light" }: { numeral?: string; children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <p className={`flex items-baseline gap-3 ${tone === "dark" ? "text-ochre" : "text-ochre-deep"}`}>
      {numeral && <span className="numeral">{numeral}.</span>}
      {numeral && <span aria-hidden className="h-px w-8 translate-y-[-0.2em] bg-current opacity-50" />}
      <span className="eyebrow">{children}</span>
    </p>
  );
}

/** Editorial section heading: eyebrow, serif title (masked reveal or scroll fill) and optional lede. */
export function SectionHeading({
  eyebrow,
  numeral,
  title,
  body,
  tone = "light",
  className = "",
  as: Tag = "h2",
  fill = false,
  size = "headline",
}: {
  eyebrow?: string;
  /** Roman chapter numeral shown before the eyebrow (e.g. "II"). */
  numeral?: string;
  title: string;
  body?: string;
  tone?: "light" | "dark";
  className?: string;
  as?: "h1" | "h2";
  /** Words darken as the heading scrolls up the page, instead of the masked line reveal. */
  fill?: boolean;
  size?: "headline" | "title" | "display";
}) {
  const lines = title.split(/(?<=[,.])\s+/).filter(Boolean);
  const sizeClass = { headline: "text-headline", title: "text-title", display: "text-display" }[size];
  return (
    <div className={className}>
      {eyebrow && (
        <Eyebrow numeral={numeral} tone={tone}>
          {eyebrow}
        </Eyebrow>
      )}
      <Tag className={`mt-6 font-display ${sizeClass}`}>{fill ? <ScrollFill text={title} tone={tone} /> : <MaskedLines lines={lines} />}</Tag>
      {body && (
        <Reveal delay={0.15}>
          <p className={`mt-7 max-w-xl text-[1.0625rem] leading-[1.8] ${tone === "dark" ? "text-ivory/80" : "text-graphite"}`}>{body}</p>
        </Reveal>
      )}
    </div>
  );
}

/** Understated text link in tracked capitals with a drawn rule. */
export function ArrowLink({ href, children, tone = "light" }: { href: string; children: ReactNode; tone?: "light" | "dark" }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-4 text-[0.7rem] font-semibold uppercase tracking-[0.24em]">
      <span className={`border-b pb-1.5 transition-colors ${tone === "dark" ? "border-ivory/40 group-hover:border-ochre" : "border-ink/30 group-hover:border-ink"}`}>
        {children}
      </span>
      <span aria-hidden className="block h-px w-6 bg-current transition-all duration-500 ease-[var(--ease-cinematic)] group-hover:w-10" />
    </Link>
  );
}

/**
 * Interior page masthead: chapter eyebrow, large serif title and a lede set to the right, then either
 * a framed, preloaded photograph or a closing hairline.
 */
export function PageIntro({
  eyebrow,
  title,
  body,
  numeral,
  image,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  numeral?: string;
  image?: { url: string; alt: string };
}) {
  const lines = title.split(/(?<=[,.])\s+/).filter(Boolean);
  if (image) {
    return (
      <section className="container-x pt-36 md:pt-48">
        <div className="grid gap-10 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <Eyebrow numeral={numeral}>{eyebrow}</Eyebrow>
            <h1 className="mt-6 font-display text-headline">
              <MaskedLines lines={lines} />
            </h1>
          </div>
          {body && (
            <Reveal delay={0.2} className="md:col-span-4">
              <p className="max-w-md text-[1.0625rem] leading-[1.8] text-graphite">{body}</p>
            </Reveal>
          )}
        </div>
        <div className="relative mt-12 aspect-[4/3] overflow-hidden bg-stone md:mt-16 md:aspect-[21/9]">
          <div className="jj-settle absolute inset-0">
            <Image src={image.url} alt={image.alt} fill preload sizes="(min-width: 1472px) 1360px, 92vw" className="object-cover" />
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="container-x pt-36 md:pt-48">
      <div className="grid gap-10 pb-14 md:grid-cols-12 md:items-end md:pb-20">
        <div className="md:col-span-8">
          <Eyebrow numeral={numeral}>{eyebrow}</Eyebrow>
          <h1 className="mt-6 font-display text-headline">
            <MaskedLines lines={lines} />
          </h1>
        </div>
        {body && (
          <Reveal delay={0.2} className="md:col-span-4">
            <p className="max-w-md text-[1.0625rem] leading-[1.8] text-graphite">{body}</p>
          </Reveal>
        )}
      </div>
      <div className="rule" />
    </section>
  );
}

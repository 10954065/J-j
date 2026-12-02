import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { MaskedLines, Reveal } from "@/components/motion/Reveal";

const ROMAN: Record<string, string> = { I: "01", II: "02", III: "03", IV: "04", V: "05", VI: "06", VII: "07", VIII: "08" };

/** Splits a headline at its first clause so the remainder can be set as the italic second line. */
export function splitAccent(title: string): string[] {
  // Split at the last clause boundary: "Slate, glass and marble," / "set into the Aburi ridge."
  const match = title.match(/^(.+[,.;])\s+(.+)$/);
  if (match) return [match[1], match[2]];
  const words = title.trim().split(/\s+/);
  if (words.length < 4) return [title];
  const half = Math.floor(words.length / 2);
  return [words.slice(0, half).join(" "), words.slice(half).join(" ")];
}

export function ArrowUpRight({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.2">
      <path d="M4 12 12 4M5.5 4H12v6.5" />
    </svg>
  );
}

/** Small-caps label, optionally numbered: "02 — The rooms". */
export function Eyebrow({ numeral, children, tone = "light" }: { numeral?: string; children: ReactNode; tone?: "light" | "dark" }) {
  const number = numeral ? (ROMAN[numeral] ?? numeral) : undefined;
  return (
    <p className={`eyebrow ${tone === "dark" ? "text-ivory/85" : "text-ink"}`}>
      {number && <span>{number} — </span>}
      {children}
    </p>
  );
}

/** Editorial heading: label, title-case serif headline with an italic second line, optional lede. */
export function SectionHeading({
  eyebrow,
  numeral,
  title,
  body,
  tone = "light",
  className = "",
  as: Tag = "h2",
  size = "headline",
}: {
  eyebrow?: string;
  numeral?: string;
  title: string;
  body?: string;
  tone?: "light" | "dark";
  className?: string;
  as?: "h1" | "h2";
  size?: "headline" | "title" | "display";
}) {
  const sizeClass = { headline: "text-headline", title: "text-title", display: "text-display" }[size];
  return (
    <div className={className}>
      {eyebrow && (
        <Eyebrow numeral={numeral} tone={tone}>
          {eyebrow}
        </Eyebrow>
      )}
      <Tag className={`mt-6 font-display capitalize ${sizeClass}`}>
        <MaskedLines lines={splitAccent(title)} accentFrom={1} accentClass={tone === "dark" ? "italic text-sage-light" : "italic text-sage"} />
      </Tag>
      {body && (
        <Reveal delay={0.15}>
          <p className={`mt-8 max-w-md text-[0.9375rem] leading-[1.9] ${tone === "dark" ? "text-ivory/80" : "text-muted"}`}>{body}</p>
        </Reveal>
      )}
    </div>
  );
}

/** Text link set over a long hairline with an arrow at its end ("Find your dates ↗"). */
export function ArrowLink({ href, children, tone = "light", className = "" }: { href: string; children: ReactNode; tone?: "light" | "dark"; className?: string }) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-w-[11rem] items-end justify-between gap-10 border-b pb-3 text-[0.8125rem] tracking-[0.02em] transition-colors ${
        tone === "dark" ? "border-ivory/45 hover:border-ivory" : "border-ink/35 hover:border-ink"
      } ${className}`}
    >
      <span className="capitalize">{children}</span>
      <span className="transition-transform duration-500 ease-[var(--ease-cinematic)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
        <ArrowUpRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

/**
 * Interior page masthead: label, title-case headline with italic second line and a lede set to the
 * right, then either a framed, preloaded photograph or a closing hairline.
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
  return (
    <section className="container-x pt-36 md:pt-48">
      <div className="grid gap-10 pb-14 md:grid-cols-12 md:items-end md:pb-20">
        <div className="md:col-span-8">
          <Eyebrow numeral={numeral}>{eyebrow}</Eyebrow>
          <h1 className="mt-6 font-display text-headline capitalize">
            <MaskedLines lines={splitAccent(title)} accentFrom={1} />
          </h1>
        </div>
        {body && (
          <Reveal delay={0.2} className="md:col-span-4">
            <p className="max-w-md text-[0.9375rem] leading-[1.9] text-muted">{body}</p>
          </Reveal>
        )}
      </div>
      {image ? (
        <div className="relative aspect-[4/3] overflow-hidden bg-stone md:aspect-[21/9]">
          <div className="jj-settle absolute inset-0">
            <Image src={image.url} alt={image.alt} fill preload sizes="(min-width: 1472px) 1340px, 90vw" className="object-cover" />
          </div>
        </div>
      ) : (
        <div className="rule" />
      )}
    </section>
  );
}
